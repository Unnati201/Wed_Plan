import os
import json
from datetime import datetime, timedelta
from config.settings import settings

if settings.GOOGLE_APPLICATION_CREDENTIALS:
    os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = settings.GOOGLE_APPLICATION_CREDENTIALS

from langchain_google_vertexai import ChatVertexAI
from langchain_core.messages import SystemMessage, HumanMessage
from guardrails.spend_limiter import limiter
from guardrails.output_validator import validate_proposal_prices
from rag.retriever import retrieve_similar_proposals, retrieve_matched_vendors
from db.client import get_supabase

llm_pro = ChatVertexAI(
    model="gemini-2.5-pro",
    project=settings.GOOGLE_CLOUD_PROJECT,
    location=settings.GOOGLE_CLOUD_LOCATION,
    temperature=0.3,
)

PROPOSAL_SYSTEM = """You are an expert wedding planner generating a personalized proposal.
Based on the client profile and similar past proposals, create a detailed proposal in JSON format.
Return ONLY valid JSON with this structure:
{
  "title": "string",
  "summary": "2-3 sentence personalized summary",
  "recommended_vendors": [
    {"category": "photography", "vendor_name": "string", "estimated_price": number, "reason": "string"}
  ],
  "budget_breakdown": {
    "items": [{"name": "string", "min": number, "max": number}],
    "total_min": number,
    "total_max": number
  },
  "timeline": [
    {"week": "12 weeks before", "milestone": "string"}
  ],
  "next_steps": ["string"]
}
All prices in INR (Indian Rupees). Be realistic and match the client's budget."""

async def proposal_node(state: dict) -> dict:
    lead_id = state["lead_id"]
    profile = state.get("lead_profile", {})

    if not limiter.check_and_add(lead_id, 8.0):
        return {"error": "Spend cap reached", "approval_pending": True, "current_phase": "proposal"}

    similar_proposals = retrieve_similar_proposals(profile)
    matched_vendors = retrieve_matched_vendors(profile)

    db = get_supabase()
    vendor_names = [v.get("name", "") for v in matched_vendors]
    vendors_db = (db.table("vendors").select("*").in_("name", vendor_names[:20]).execute().data or []) if vendor_names else []

    context = f"""
CLIENT PROFILE:
- Wedding date: {profile.get('wedding_date', 'TBD')}
- Guests: {profile.get('guest_count', 'Unknown')}
- Budget: ₹{profile.get('budget_min', 0):,} to ₹{profile.get('budget_max', 0):,}
- Style: {', '.join(profile.get('style_tags', []))}
- Location: {profile.get('location', 'TBD')}

SIMILAR PAST PROPOSALS (reference):
{json.dumps(similar_proposals[:3], indent=2) if similar_proposals else 'No similar proposals found.'}

AVAILABLE VENDORS (use these names, stay within their price ranges):
{json.dumps([{'name': v['name'], 'category': v['category'], 'budget_min': v.get('budget_min'), 'budget_max': v.get('budget_max')} for v in vendors_db[:8]], indent=2)}
"""

    resp = llm_pro.invoke([
        SystemMessage(content=PROPOSAL_SYSTEM),
        HumanMessage(content=context),
    ])

    try:
        raw = resp.content.strip().strip("```json").strip("```").strip()
        content_json = json.loads(raw)
    except Exception:
        content_json = {
            "title": "Wedding Proposal", "summary": resp.content,
            "recommended_vendors": [], "budget_breakdown": {"items": [], "total_min": 0, "total_max": 0},
            "timeline": [], "next_steps": []
        }

    all_ok, flagged = validate_proposal_prices(content_json, vendors_db)
    status = "draft" if all_ok else "flagged"
    flag_reason = "; ".join(flagged) if flagged else None

    resp_db = db.table("proposals").insert({
        "lead_id": lead_id, "version": 1,
        "content_json": content_json, "status": status, "flag_reason": flag_reason,
    }).execute()
    proposal_id = resp_db.data[0]["proposal_id"] if resp_db.data else None

    db.table("approvals").insert({
        "lead_id": lead_id, "action_type": "send_proposal",
        "action_payload": {"proposal_id": proposal_id, "status": status},
        "expires_at": (datetime.utcnow() + timedelta(hours=24)).isoformat(),
    }).execute()

    db.table("leads").update({"status": "proposal_ready"}).eq("lead_id", lead_id).execute()

    return {
        "proposal_content": content_json,
        "approval_pending": True,
        "current_phase": "proposal",
        "next_message": "We've prepared a personalized proposal for your wedding! Our coordinator will review and send it to you shortly. 💐",
        "actions": [{"type": "send_whatsapp", "payload": {"message": "We've prepared a personalized proposal for your wedding! Our coordinator will review and send it to you shortly. 💐"}}],
        "api_spend_inr": state.get("api_spend_inr", 0) + 8.0,
    }
