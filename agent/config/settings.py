from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    GOOGLE_APPLICATION_CREDENTIALS: str = ""
    GOOGLE_CLOUD_PROJECT: str = "data-platform-391617"
    GOOGLE_CLOUD_LOCATION: str = "us-central1"

    PINECONE_API_KEY: str = ""
    PINECONE_INDEX_NAME: str = "wedding-ai"

    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_KEY: str = ""

    REDIS_URL: str = ""
    BACKEND_URL: str = "http://localhost:3001"

    SPEND_CAP_INR: float = 40.0
    MIN_CONFIDENCE: float = 0.70
    PRICE_DEVIATION_THRESHOLD: float = 0.15
    MAX_LOOP_COUNT: int = 5

    model_config = {"env_file": ".env"}

settings = Settings()
