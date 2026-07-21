import os
import json
from config.settings import settings

if settings.GOOGLE_APPLICATION_CREDENTIALS:
    os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = settings.GOOGLE_APPLICATION_CREDENTIALS

from langchain_google_vertexai import ChatVertexAI
from langchain_core.messages import SystemMessage, HumanMessage
from guardrails.pii_masker import sanitize_input
from guardrails.output_validator import validate_classification
from guardrails.spend_limiter import limiter
from db.client import get_supabase

llm = ChatVertexAI(
    model="gemini-2.5-flash",
    project=settings.GOOGLE_CLOUD_PROJECT,
    location=settings.GOOGLE_CLOUD_LOCATION,
    temperature=0.2,
)

CLASSIFY_PROMPT = """You are a lead classifier for a wedding planning company.
Classify the inquiry and respond ONLY with valid JSON.
Response format: {"classification": "spam|unqualified|qualified|hot", "confidence": 0.0-1.0, "reason": "brief reason"}
- hot: clear intent, budget mentioned, urgent date
- qualified: genuine interest, some details
- unqualified: vague, no wedding context
- spam: promotional, irrelevant"""

async def intake_node(state: dict) -> dict:
    lead_id = state["lead_id"]
    messages = state["messages"]
    last_msg = messages[-1]["content"] if messages else ""
    safe_input = sanitize_input(last_msg)
    profile = dict(state.get("lead_profile", {}))
    loop_count = state.get("loop_count", 0)

    classification = state.get("classification", "")
    confidence = state.get("confidence", 0.0)

    if not classification:
        resp = llm.invoke([
            SystemMessage(content=CLASSIFY_PROMPT),
            HumanMessage(content=safe_input),
        ])
        ok = True
        try:
            raw = resp.content.strip().strip("```json").strip("```").strip()
            parsed = json.loads(raw)
            ok, _ = validate_classification(parsed)
        except Exception:
            ok = False

        if ok:
            classification = parsed["classification"]
            confidence = parsed["confidence"]
        else:
            classification = "unqualified"
            confidence = 0.5

        db = get_supabase()
        db.table("leads").update({
            "classification": classification,
            "confidence": confidence,
            "status": "intake",
        }).eq("lead_id", lead_id).execute()

        limiter.check_and_add(lead_id, 0.5)

    if classification in ("spam", "unqualified"):
        return {"classification": classification, "confidence": confidence, "current_phase": "intake"}

    if last_msg:
        profile = _extract_profile_fields(profile, safe_input, loop_count)

    next_question = _get_next_question(profile)

    clean = _clean_profile(profile)
    db = get_supabase()
    if clean:
        db.table("lead_profiles").upsert(
            {"lead_id": lead_id, **clean}, on_conflict="lead_id"
        ).execute()
    else:
        try:
            db.table("lead_profiles").insert({"lead_id": lead_id}).execute()
        except Exception:
            pass  # row already exists
    limiter.check_and_add(lead_id, 0.3)

    actions = []
    next_message = ""
    if next_question:
        next_message = next_question
        actions = [{"type": "send_whatsapp", "payload": {"message": next_question}}]

    return {
        "classification": classification,
        "confidence": confidence,
        "lead_profile": profile,
        "next_message": next_message,
        "actions": actions,
        "loop_count": loop_count + 1,
        "current_phase": "intake",
        "api_spend_inr": state.get("api_spend_inr", 0) + 0.8,
    }

def _try_parse_date(text: str) -> str | None:
    from dateutil import parser as dp
    from datetime import date
    try:
        d = dp.parse(text, fuzzy=True, dayfirst=False)
        if d.date() < date(2025, 1, 1):
            return None
        return d.strftime("%Y-%m-%d")
    except (ValueError, OverflowError, TypeError):
        return None

def _get_next_question(profile: dict) -> str | None:
    if not profile.get("wedding_date"):
        return "When is your wedding? Please share the date (e.g., 15 March 2026) 💍"
    if not profile.get("guest_count"):
        return "Wonderful! How many guests are you expecting approximately?"
    if not profile.get("budget_min"):
        return "What is your approximate total budget? (e.g., ₹5 lakhs to ₹10 lakhs)"
    if not profile.get("style_tags"):
        return "What wedding style appeals to you? (e.g., luxury, traditional, boho, destination)"
    if not profile.get("location"):
        return "Which city or area are you planning the wedding in?"
    return None

def _extract_profile_fields(profile: dict, text: str, loop_count: int) -> dict:
    """
    On loop_count==0 (initial inquiry): pick up only date, style, and city keywords.
    On subsequent turns: use the current profile state to infer which question was
    last asked, then extract the answer for that field.
    """
    profile = dict(profile)
    text_lower = text.lower().strip()

    cities = ["mumbai", "delhi", "bangalore", "bengaluru", "hyderabad", "chennai",
              "kolkata", "pune", "jaipur", "udaipur", "goa", "agra"]

    if loop_count == 0:
        # Initial inquiry — grab safe structured fields only (no bare numbers)
        if not profile.get("wedding_date"):
            parsed = _try_parse_date(text)
            if parsed:
                profile["wedding_date"] = parsed
        if not profile.get("style_tags"):
            tags = [s for s in ["luxury", "traditional", "boho", "destination", "rustic", "outdoor"]
                    if s in text_lower]
            if tags:
                profile["style_tags"] = tags
        if not profile.get("location"):
            for city in cities:
                if city in text_lower:
                    profile["location"] = city.title()
                    break
        return profile

    # On follow-up turns, infer which field the user just answered based on what's
    # still missing — matches the order _get_next_question asks questions.
    if not profile.get("wedding_date"):
        parsed = _try_parse_date(text)
        if parsed:
            profile["wedding_date"] = parsed
    elif not profile.get("guest_count"):
        nums = [int(w) for w in text.split() if w.isdigit() and 5 <= int(w) <= 5000]
        if nums:
            profile["guest_count"] = nums[0]
    elif not profile.get("budget_min"):
        text_l = text_lower
        # Determine unit multiplier
        if "crore" in text_l or "cr" in text_l:
            mult = 10_000_000
        elif "lakh" in text_l or "lac" in text_l:
            mult = 100_000
        else:
            mult = 1
        raw = [w.replace(",", "").replace("₹", "") for w in text.split()
               if any(c.isdigit() for c in w)]
        nums = []
        for n in raw:
            try:
                nums.append(int(n))
            except ValueError:
                pass
        if mult == 1 and nums:
            # No unit keyword — treat small numbers as lakhs (common user shorthand)
            if all(n <= 1000 for n in nums):
                mult = 100_000
        if len(nums) >= 2:
            lo, hi = sorted(nums[:2])
            profile["budget_min"] = lo * mult
            profile["budget_max"] = hi * mult
        elif len(nums) == 1:
            v = nums[0] * mult
            profile["budget_min"] = int(v * 0.8)
            profile["budget_max"] = int(v * 1.2)
    elif not profile.get("style_tags"):
        tags = [s for s in ["luxury", "traditional", "boho", "destination", "rustic", "outdoor"]
                if s in text_lower]
        profile["style_tags"] = tags or ["traditional"]
    elif not profile.get("location"):
        for city in cities:
            if city in text_lower:
                profile["location"] = city.title()
                break
        if not profile.get("location"):
            profile["location"] = text.strip()[:80]

    return profile

def _clean_profile(profile: dict) -> dict:
    return {k: v for k, v in profile.items() if v is not None and v != "" and v != []}
