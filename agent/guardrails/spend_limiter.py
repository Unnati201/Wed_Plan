import redis as redis_lib
from config.settings import settings

class SpendLimiter:
    def __init__(self):
        self._redis = None
        self._mem: dict[str, float] = {}  # fallback when Redis unavailable
        self.cap = settings.SPEND_CAP_INR
        if settings.REDIS_URL:
            try:
                r = redis_lib.from_url(settings.REDIS_URL, decode_responses=True, socket_connect_timeout=2)
                r.ping()
                self._redis = r
            except Exception:
                pass  # no Redis — use in-memory

    def check_and_add(self, lead_id: str, cost_inr: float) -> bool:
        if self._redis:
            key = f"spend:{lead_id}"
            current = float(self._redis.get(key) or 0)
            if current + cost_inr > self.cap:
                return False
            pipe = self._redis.pipeline()
            pipe.incrbyfloat(key, cost_inr)
            pipe.expire(key, 86400)
            pipe.execute()
        else:
            current = self._mem.get(lead_id, 0.0)
            if current + cost_inr > self.cap:
                return False
            self._mem[lead_id] = current + cost_inr
        return True

    def get_spent(self, lead_id: str) -> float:
        if self._redis:
            return float(self._redis.get(f"spend:{lead_id}") or 0)
        return self._mem.get(lead_id, 0.0)

limiter = SpendLimiter()
