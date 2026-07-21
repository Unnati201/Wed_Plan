from typing import TypedDict, Annotated
import operator
from langgraph.graph import StateGraph, END
from agents.intake import intake_node
from agents.proposal import proposal_node
from agents.vendor import vendor_node

class AgentState(TypedDict):
    engagement_id: str
    lead_id: str
    messages: Annotated[list, operator.add]
    lead_profile: dict
    current_phase: str
    classification: str
    confidence: float
    proposal_content: dict
    pdf_url: str
    approval_pending: bool
    next_message: str
    actions: Annotated[list, operator.add]
    api_spend_inr: float
    loop_count: int
    error: str

def route_after_intake(state: AgentState) -> str:
    """
    Webhook-based design: one WhatsApp message = one graph invocation.
    Never loop "intake→intake" in a single run — wait for the next message.
    """
    if state["classification"] in ("spam", "unqualified"):
        return END
    if state["confidence"] < 0.70:
        return "escalate"
    profile = state.get("lead_profile", {})
    required = ["wedding_date", "guest_count", "budget_min", "budget_max", "style_tags", "location"]
    complete = all(profile.get(f) for f in required)
    if complete:
        return "proposal"
    # Profile incomplete — we already sent a question via actions; stop and wait
    return END

def route_after_proposal(state: AgentState) -> str:
    if state.get("approval_pending"):
        return END
    return "vendor"

async def escalate_node(state: AgentState) -> dict:
    from db.client import get_supabase
    from datetime import datetime, timedelta
    db = get_supabase()
    db.table("approvals").insert({
        "lead_id": state["lead_id"],
        "action_type": "escalate_to_human",
        "action_payload": {
            "reason": "low_confidence" if state["confidence"] < 0.70 else "max_loops",
            "classification": state.get("classification"),
        },
        "expires_at": (datetime.utcnow() + timedelta(hours=24)).isoformat(),
    }).execute()
    return {
        "current_phase": "escalated",
        "next_message": "I'm connecting you with one of our coordinators who will be in touch shortly.",
        "actions": [{"type": "send_whatsapp", "payload": {
            "message": "I'm connecting you with one of our coordinators who will be in touch shortly."
        }}],
    }

def build_graph():
    g = StateGraph(AgentState)
    g.add_node("intake", intake_node)
    g.add_node("proposal", proposal_node)
    g.add_node("vendor", vendor_node)
    g.add_node("escalate", escalate_node)
    g.set_entry_point("intake")
    g.add_conditional_edges("intake", route_after_intake, {
        "proposal": "proposal",
        "escalate": "escalate",
        END: END,
    })
    g.add_conditional_edges("proposal", route_after_proposal, {
        "vendor": "vendor",
        END: END,
    })
    g.add_edge("vendor", END)
    g.add_edge("escalate", END)
    return g.compile()

_graph = None

async def run_agent_graph(lead_id: str, inquiry_text: str, sender_info: dict,
                          source: str, conversation_history: list = []) -> dict:
    global _graph
    if _graph is None:
        _graph = build_graph()

    # Load saved profile from prior turns so field extraction is cumulative
    from db.client import get_supabase
    db = get_supabase()
    saved_profile = {}
    saved_classification = ""
    saved_confidence = 0.0
    try:
        r = db.table("lead_profiles").select("*").eq("lead_id", lead_id).execute()
        if r.data:
            saved_profile = {k: v for k, v in r.data[0].items()
                             if k not in ("profile_id", "lead_id", "updated_at", "notes") and v is not None}
        lr = db.table("leads").select("classification,confidence").eq("lead_id", lead_id).execute()
        if lr.data:
            saved_classification = lr.data[0].get("classification") or ""
            saved_confidence = float(lr.data[0].get("confidence") or 0)
    except Exception:
        pass

    initial_state: AgentState = {
        "engagement_id": "",
        "lead_id": lead_id,
        "messages": conversation_history + [{"role": "user", "content": inquiry_text}],
        "lead_profile": saved_profile,
        "current_phase": "intake",
        "classification": saved_classification,
        "confidence": saved_confidence,
        "proposal_content": {},
        "pdf_url": "",
        "approval_pending": False,
        "next_message": "",
        "actions": [],
        "api_spend_inr": 0.0,
        "loop_count": len(conversation_history) // 2,  # approx turns so far
        "error": "",
    }

    final_state = await _graph.ainvoke(initial_state)
    return {
        "actions": final_state.get("actions", []),
        "phase": final_state.get("current_phase", ""),
        "next_message": final_state.get("next_message", ""),
        "state_update": {
            "classification": final_state.get("classification"),
            "confidence": final_state.get("confidence"),
            "lead_profile": final_state.get("lead_profile"),
            "api_spend_inr": final_state.get("api_spend_inr"),
        },
    }
