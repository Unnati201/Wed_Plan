from pinecone import Pinecone
from config.settings import settings

_pc = None
_index = None

def get_index():
    global _pc, _index
    if _index is None:
        _pc = Pinecone(api_key=settings.PINECONE_API_KEY)
        _index = _pc.Index(settings.PINECONE_INDEX_NAME)
    return _index

def upsert_vectors(namespace: str, vectors: list[dict]):
    get_index().upsert(vectors=vectors, namespace=namespace)

def query_vectors(namespace: str, vector: list[float], top_k: int = 5, filter: dict = None) -> list[dict]:
    resp = get_index().query(
        vector=vector,
        top_k=top_k,
        namespace=namespace,
        filter=filter,
        include_metadata=True,
    )
    return resp.get("matches", [])
