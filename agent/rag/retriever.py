from rag.embeddings import embed_text
from rag.pinecone_client import query_vectors

def retrieve_similar_proposals(lead_profile: dict) -> list[dict]:
    query = (
        f"wedding {' '.join(lead_profile.get('style_tags', []))} "
        f"{lead_profile.get('location', '')} "
        f"budget {lead_profile.get('budget_min', 0)} to {lead_profile.get('budget_max', 0)} "
        f"guests {lead_profile.get('guest_count', 0)}"
    )
    vector = embed_text(query)
    pinecone_filter = {}
    if lead_profile.get("budget_max"):
        pinecone_filter["budget_max"] = {"$lte": float(lead_profile["budget_max"]) * 1.3}
    matches = query_vectors("proposals", vector, top_k=5, filter=pinecone_filter or None)
    return [m["metadata"] for m in matches if m["score"] > 0.6]

def retrieve_matched_vendors(lead_profile: dict) -> list[dict]:
    style = " ".join(lead_profile.get("style_tags", []))
    query = f"vendor {style} {lead_profile.get('location', '')} wedding"
    vector = embed_text(query)
    pinecone_filter = {}
    if lead_profile.get("budget_max"):
        pinecone_filter["budget_min"] = {"$lte": float(lead_profile["budget_max"])}
    matches = query_vectors("vendors", vector, top_k=12, filter=pinecone_filter or None)
    return [m["metadata"] for m in matches if m["score"] > 0.5]
