from db.client import get_supabase
from guardrails.spend_limiter import limiter

async def vendor_node(state: dict) -> dict:
    lead_id = state["lead_id"]
    profile = state.get("lead_profile", {})
    wedding_date = profile.get("wedding_date", "")
    style_tags = profile.get("style_tags", [])
    budget_max = profile.get("budget_max", 999999)

    db = get_supabase()
    vendors_resp = db.table("vendors").select("*").eq("is_active", True).lte("budget_min", budget_max).execute()
    vendors = vendors_resp.data or []

    # Filter by style overlap
    matched = [v for v in vendors if any(s in v.get("style_tags", []) for s in style_tags)] or vendors[:10]
    matched = matched[:10]

    actions = []
    for v in matched:
        msg = (
            f"Hi {v['name']}! 👋 We have a couple planning a {', '.join(style_tags)} wedding "
            f"on {wedding_date} with ~{profile.get('guest_count', '?')} guests. "
            f"Are you available on this date? Please reply YES or NO. Thank you! 🙏"
        )
        actions.append({
            "type": "send_whatsapp",
            "payload": {"phone": v["phone"], "message": msg},
        })
        db.table("vendor_availability").upsert({
            "vendor_id": v["vendor_id"],
            "wedding_date": wedding_date,
            "status": "no_response",
            "lead_id": lead_id,
        }).execute()

    limiter.check_and_add(lead_id, 0.2)

    return {
        "current_phase": "vendor",
        "actions": actions,
        "next_message": f"We're checking availability with {len(matched)} vendors for your date!",
    }
