import os
from config.settings import settings

if settings.GOOGLE_APPLICATION_CREDENTIALS:
    os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = settings.GOOGLE_APPLICATION_CREDENTIALS

from langchain_google_vertexai import VertexAIEmbeddings

_embeddings: VertexAIEmbeddings | None = None

def _get():
    global _embeddings
    if _embeddings is None:
        _embeddings = VertexAIEmbeddings(
            model_name="text-embedding-004",
            project=settings.GOOGLE_CLOUD_PROJECT,
            location=settings.GOOGLE_CLOUD_LOCATION,
        )
    return _embeddings

def embed_text(text: str) -> list[float]:
    return _get().embed_query(text)

def embed_batch(texts: list[str]) -> list[list[float]]:
    return _get().embed_documents(texts)
