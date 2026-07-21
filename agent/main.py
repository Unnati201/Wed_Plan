import os, json, tempfile

# On Railway/cloud: write GCP credentials from env var to a temp file
_creds_json = os.environ.get("GOOGLE_CREDENTIALS_JSON")
if _creds_json and not os.path.isfile(os.environ.get("GOOGLE_APPLICATION_CREDENTIALS", "")):
    _tmp = tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False)
    _tmp.write(_creds_json)
    _tmp.close()
    os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = _tmp.name

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import traceback

from agents.graph import run_agent_graph
from rag.pinecone_client import get_index
from rag.embeddings import embed_text
from db.client import get_supabase

app = FastAPI(title="WeddingAI Agent Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class ProcessInquiryRequest(BaseModel):
    lead_id: str
    inquiry_text: str
    sender_info: dict
    source: str
    conversation_history: list = []

class EmbedVendorsRequest(BaseModel):
    vendors: list[dict]

@app.get("/health")
async def health():
    return {"status": "ok", "service": "WeddingAI Agent"}

@app.post("/process-inquiry")
async def process_inquiry(req: ProcessInquiryRequest):
    try:
        result = await run_agent_graph(
            lead_id=req.lead_id,
            inquiry_text=req.inquiry_text,
            sender_info=req.sender_info,
            source=req.source,
            conversation_history=req.conversation_history,
        )
        return {"success": True, "data": result}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/embed-vendors")
async def embed_vendors(req: EmbedVendorsRequest):
    try:
        index = get_index()
        vectors = []
        for v in req.vendors:
            text = f"{v['name']} {v['category']} {' '.join(v.get('style_tags', []))} {v.get('location', '')} budget {v.get('budget_min', 0)} to {v.get('budget_max', 0)}"
            embedding = embed_text(text)
            vectors.append({
                "id": v["vendor_id"],
                "values": embedding,
                "metadata": {
                    "vendor_id": v["vendor_id"],
                    "name": v["name"],
                    "category": v["category"],
                    "style_tags": v.get("style_tags", []),
                    "location": v.get("location", ""),
                    "budget_min": float(v.get("budget_min", 0)),
                    "budget_max": float(v.get("budget_max", 999999)),
                    "rating": float(v.get("rating", 0)),
                },
            })
        index.upsert(vectors=vectors, namespace="vendors")

        db = get_supabase()
        for v in req.vendors:
            db.table("vendors").update({"pinecone_synced_at": "now()"}).eq("vendor_id", v["vendor_id"]).execute()

        return {"success": True, "data": {"embedded": len(vectors)}}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/embed-all-vendors")
async def embed_all_vendors():
    """Fetch all vendors from Supabase and embed them into Pinecone."""
    try:
        db = get_supabase()
        vendors = db.table("vendors").select("*").execute().data or []
        if not vendors:
            return {"success": True, "data": {"embedded": 0}}
        index = get_index()
        vectors = []
        for v in vendors:
            text = f"{v['name']} {v['category']} {' '.join(v.get('style_tags') or [])} {v.get('location', '')} budget {v.get('budget_min', 0)} to {v.get('budget_max', 0)}"
            embedding = embed_text(text)
            vectors.append({
                "id": v["vendor_id"],
                "values": embedding,
                "metadata": {
                    "vendor_id": v["vendor_id"],
                    "name": v["name"],
                    "category": v["category"],
                    "style_tags": v.get("style_tags") or [],
                    "location": v.get("location", ""),
                    "budget_min": float(v.get("budget_min") or 0),
                    "budget_max": float(v.get("budget_max") or 999999),
                    "rating": float(v.get("rating") or 0),
                },
            })
        index.upsert(vectors=vectors, namespace="vendors")
        db.table("vendors").update({"pinecone_synced_at": "now()"}).neq("vendor_id", "00000000-0000-0000-0000-000000000000").execute()
        return {"success": True, "data": {"embedded": len(vectors)}}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
