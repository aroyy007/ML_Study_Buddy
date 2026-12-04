# ML Study Buddy - FastAPI backend (single source of truth; app.py at repo root just re-exports `app`)
import json
import os
import sys
import tempfile
import threading
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

sys.path.insert(0, str(Path(__file__).parent))

try:  # pick up backend/.env when started with plain `uvicorn main:app`
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).parent / ".env")
except ImportError:
    pass

from config import config
from rag import VectorStoreManager, RAGChain

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
MAX_QUESTION_CHARS = 4000
IMAGE_MIME = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
              ".webp": "image/webp", ".gif": "image/gif"}

vector_store: Optional[VectorStoreManager] = None
rag_chain: Optional[RAGChain] = None
_init_lock = threading.Lock()


# --- Models ---

class QueryRequest(BaseModel):
    question: str = Field(max_length=MAX_QUESTION_CHARS)
    session_id: str = Field(default="default", max_length=128)

class SourceModel(BaseModel):
    index: int
    title: str
    url: Optional[str] = None
    page: Optional[int] = None
    snippet: str = ""

class QueryResponse(BaseModel):
    answer: str
    sources: List[SourceModel]

class HealthResponse(BaseModel):
    status: str
    document_count: int
    index_loaded: bool

class TranscribeResponse(BaseModel):
    transcription: str

class ImageQueryResponse(BaseModel):
    answer: str
    sources: List[SourceModel]
    extracted_text: str

class UploadResponse(BaseModel):
    message: str
    filename: str
    chunks_added: int


# --- FAISS index download (Hugging Face Spaces store big files in Git LFS) ---

def download_faiss_index() -> bool:
    index_dir = Path(config.faiss_index_path)
    index_file = index_dir / "index.faiss"
    if index_file.exists() and index_file.stat().st_size > 1000:
        return True
    space_id = os.getenv("SPACE_ID")
    if not space_id:
        return False
    try:
        from huggingface_hub import hf_hub_download
    except ImportError:
        return False
    index_dir.mkdir(parents=True, exist_ok=True)
    for prefix in ("backend/faiss_index", "faiss_index"):   # repo layout differs between deployments
        try:
            for name in ("index.faiss", "index.pkl"):
                downloaded = hf_hub_download(repo_id=space_id, repo_type="space", filename=f"{prefix}/{name}")
                (index_dir / name).write_bytes(Path(downloaded).read_bytes())
            print(f"✅ Downloaded FAISS index from {space_id}/{prefix}")
            return True
        except Exception as e:
            print(f"⚠️ {prefix}: {e}")
    return False


# --- Lifespan ---

@asynccontextmanager
async def lifespan(app: FastAPI):
    global vector_store
    print("🚀 Starting ML Study Buddy API")
    print("✅ Groq API key configured" if config.groq_api_key else "⚠️ GROQ_API_KEY not set!")
    download_faiss_index()
    vector_store = VectorStoreManager(embedding_model=config.embedding_model, index_path=config.faiss_index_path)
    yield
    print("👋 Shutting down")


app = FastAPI(
    title="ML Study Buddy API",
    description=f"RAG-based Q&A for machine learning topics using {config.llm_model} on Groq",
    version="3.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


# --- Rate limiting (in-memory sliding window per client IP; fine for a single instance) ---

_hits: Dict[str, deque] = defaultdict(deque)
_hits_lock = threading.Lock()
RATE_LIMITED_PATHS = ("/query", "/query-image", "/query/stream", "/transcribe")

@app.middleware("http")
async def rate_limit(request: Request, call_next):
    if request.method == "POST" and request.url.path in RATE_LIMITED_PATHS and config.rate_limit_per_minute > 0:
        # Behind HF/Vercel proxies the real client is the first X-Forwarded-For entry
        fwd = request.headers.get("x-forwarded-for", "")
        ip = fwd.split(",")[0].strip() or (request.client.host if request.client else "unknown")
        now = time.monotonic()
        with _hits_lock:
            q = _hits[ip]
            while q and now - q[0] > 60:
                q.popleft()
            if len(q) >= config.rate_limit_per_minute:
                retry = max(1, int(60 - (now - q[0])))
                return JSONResponse({"detail": "Rate limit exceeded. Please slow down."},
                                    status_code=429, headers={"Retry-After": str(retry)})
            q.append(now)
            if len(_hits) > 10000:   # drop idle clients
                for k in [k for k, v in _hits.items() if not v or now - v[-1] > 60]:
                    _hits.pop(k, None)
    return await call_next(request)


# --- Helpers ---

def ensure_rag_initialized() -> RAGChain:
    """Lazy load of the index and chain on first use."""
    global rag_chain
    if vector_store is None:
        raise HTTPException(status_code=503, detail="System not initialized")
    with _init_lock:
        if not vector_store.is_loaded and not vector_store.load_index():
            raise HTTPException(status_code=503, detail="No index available.")
        if rag_chain is None:
            if not config.groq_api_key:
                raise HTTPException(status_code=503, detail="GROQ_API_KEY not configured")
            rag_chain = RAGChain(
                llm_model=config.llm_model,
                retriever=vector_store.get_retriever({"k": config.top_k_results}),
                groq_api_key=config.groq_api_key,
            )
    return rag_chain


def require_groq():
    if not config.groq_api_key:
        raise HTTPException(status_code=503, detail="GROQ_API_KEY not configured")


async def read_limited(upload: UploadFile) -> bytes:
    data = await upload.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File too large (max 10 MB)")
    return data


def sources_as_dicts(sources: List[Dict[str, Any]]) -> List[SourceModel]:
    return [SourceModel(**s) for s in sources]


# --- Endpoints ---

@app.get("/", tags=["Root"])
async def root():
    return {"name": "ML Study Buddy API", "version": app.version, "status": "running", "docs": "/docs", "health": "/health"}


@app.get("/health", response_model=HealthResponse, tags=["Health"])
async def health_check():
    index_file = Path(config.faiss_index_path) / "index.faiss"
    loaded = bool(vector_store and vector_store.is_loaded)
    return HealthResponse(
        status="healthy" if index_file.exists() else "no_index",
        document_count=vector_store.get_document_count() if loaded else 0,
        index_loaded=loaded,
    )


@app.post("/query", response_model=QueryResponse, tags=["Query"])
def query_endpoint(request: QueryRequest):
    chain = ensure_rag_initialized()
    if not request.question.strip():
        raise HTTPException(status_code=422, detail="Question cannot be empty")
    try:
        r = chain.query(request.question, request.session_id)
        return QueryResponse(answer=r.answer, sources=sources_as_dicts(r.sources))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing query: {e}")


@app.post("/query/stream", tags=["Query"])
def query_stream_endpoint(request: QueryRequest):
    """Server-Sent Events: `sources` event, many `token` events, then `done` (or `error`)."""
    chain = ensure_rag_initialized()
    if not request.question.strip():
        raise HTTPException(status_code=422, detail="Question cannot be empty")

    def sse(event: str, data: Any) -> str:
        return f"event: {event}\ndata: {json.dumps(data)}\n\n"

    def generate():
        try:
            for kind, payload in chain.stream(request.question, request.session_id):
                if kind == "done":
                    yield sse("done", {})
                else:
                    yield sse(kind, payload)
        except Exception as e:
            yield sse("error", {"detail": f"Error processing query: {e}"})

    return StreamingResponse(generate(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.post("/query-image", response_model=ImageQueryResponse, tags=["Query"])
async def query_image_endpoint(image: UploadFile = File(...), question: str = Form(""), session_id: str = Form("default")):
    """Extract text/description from an image with a vision model, then run RAG on it."""
    chain = ensure_rag_initialized()
    ext = Path(image.filename or "").suffix.lower()
    if ext not in IMAGE_MIME:
        raise HTTPException(status_code=400, detail=f"Unsupported image format. Allowed: {', '.join(IMAGE_MIME)}")
    question = question[:MAX_QUESTION_CHARS]
    content = await read_limited(image)

    from vision import ImageTextExtractor
    try:
        extracted = ImageTextExtractor(config.groq_api_key, config.vision_model).extract(content, IMAGE_MIME[ext])
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Image analysis failed: {e}")

    if not extracted and not question:
        raise HTTPException(status_code=400, detail="Could not read the image and no question was provided")
    if question and extracted:
        combined = f"Content extracted from an image:\n'''{extracted}'''\n\nUser question: {question}"
    elif extracted:
        combined = f"Explain this content from an image:\n{extracted}"
    else:
        combined = question

    try:
        r = chain.query(combined, session_id[:128])
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image query error: {e}")
    return ImageQueryResponse(answer=r.answer, sources=sources_as_dicts(r.sources), extracted_text=extracted)


@app.post("/transcribe", response_model=TranscribeResponse, tags=["Voice"])
async def transcribe_audio(audio: UploadFile = File(...)):
    require_groq()
    content = await read_limited(audio)
    from voice import SpeechToText
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp.write(content)
        temp_path = tmp.name
    try:
        text = SpeechToText(config.groq_api_key, config.whisper_model).transcribe(temp_path)
        return TranscribeResponse(transcription=text)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Transcription error: {e}")
    finally:
        os.remove(temp_path)


@app.delete("/session/{session_id}", tags=["Session"])
async def clear_session(session_id: str):
    if rag_chain:
        rag_chain.clear_session(session_id)
    return {"message": f"Session {session_id} cleared"}


@app.post("/upload", response_model=UploadResponse, tags=["Documents"])
async def upload_document(file: UploadFile = File(...), x_admin_token: str = Header(default="")):
    """Add a PDF to the knowledge base. Requires the X-Admin-Token header."""
    import hmac
    if not config.admin_token:
        raise HTTPException(status_code=403, detail="Uploads are disabled (ADMIN_TOKEN not set)")
    if not hmac.compare_digest(x_admin_token, config.admin_token):
        raise HTTPException(status_code=401, detail="Invalid admin token")
    if vector_store is None:
        raise HTTPException(status_code=503, detail="Vector store not initialized")
    if not (file.filename or "").lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    content = await read_limited(file)

    from langchain_community.document_loaders import PyMuPDFLoader
    from langchain_text_splitters import RecursiveCharacterTextSplitter
    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
        tmp.write(content)
        temp_path = tmp.name
    try:
        documents = PyMuPDFLoader(temp_path).load()
        for d in documents:
            d.metadata["source_file"] = file.filename
        chunks = RecursiveCharacterTextSplitter(chunk_size=config.chunk_size, chunk_overlap=config.chunk_overlap).split_documents(documents)
        with _init_lock:
            if not vector_store.is_loaded:
                vector_store.load_index()
            count = vector_store.add_documents(chunks)
            vector_store.save_index()
        return UploadResponse(message="Document processed successfully", filename=file.filename, chunks_added=count)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload error: {e}")
    finally:
        os.remove(temp_path)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=config.api_host, port=config.api_port, reload=True)
