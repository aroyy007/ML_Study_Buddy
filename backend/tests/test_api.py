import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pytest
from fastapi.testclient import TestClient

import main
from rag.chain import RAGResponse


class FakeChain:
    def query(self, q, sid):
        return RAGResponse(answer=f"echo:{q}", sources=[{"index": 1, "title": "t", "url": None, "page": None, "snippet": "s"}])

    def stream(self, q, sid):
        yield "sources", [{"index": 1, "title": "t", "url": None, "page": None, "snippet": "s"}]
        yield "token", "he"
        yield "token", "llo"
        yield "done", "hello"

    def clear_session(self, sid):
        pass


class FakeStore:
    is_loaded = True
    def get_document_count(self): return 3


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(main, "vector_store", FakeStore())
    monkeypatch.setattr(main, "rag_chain", FakeChain())
    main._hits.clear()
    return TestClient(main.app)


def test_query(client):
    r = client.post("/query", json={"question": "hi", "session_id": "s"})
    assert r.status_code == 200 and r.json()["answer"] == "echo:hi"
    assert r.json()["sources"][0]["index"] == 1


def test_stream_sse(client):
    r = client.post("/query/stream", json={"question": "hi"})
    assert r.headers["content-type"].startswith("text/event-stream")
    body = r.text
    assert "event: sources" in body and body.count("event: token") == 2 and "event: done" in body


def test_audio_endpoint_is_gone(client):
    assert client.get("/audio/../../etc/passwd").status_code == 404
    assert client.post("/voice-query").status_code == 404


def test_empty_and_oversized_question(client):
    assert client.post("/query", json={"question": "  "}).status_code == 422
    assert client.post("/query", json={"question": "x" * 5000}).status_code == 422


def test_upload_requires_admin_token(client, monkeypatch):
    monkeypatch.setattr(main.config, "admin_token", "")
    assert client.post("/upload", files={"file": ("a.pdf", b"x")}).status_code == 403
    monkeypatch.setattr(main.config, "admin_token", "secret")
    assert client.post("/upload", files={"file": ("a.pdf", b"x")}, headers={"X-Admin-Token": "nope"}).status_code == 401


def test_rate_limit(client, monkeypatch):
    monkeypatch.setattr(main.config, "rate_limit_per_minute", 3)
    codes = [client.post("/query", json={"question": "hi"}).status_code for _ in range(5)]
    assert codes == [200, 200, 200, 429, 429]


def test_cors_blocks_unknown_origin(client):
    ok = client.get("/health", headers={"Origin": "http://localhost:3000"})
    bad = client.get("/health", headers={"Origin": "https://evil.example"})
    assert ok.headers.get("access-control-allow-origin") == "http://localhost:3000"
    assert "access-control-allow-origin" not in bad.headers
