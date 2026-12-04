# RAG Chain with Groq LLM: conversation memory, follow-up condensing, numbered citations, streaming
import threading
from collections import OrderedDict
from dataclasses import dataclass, field
from typing import Any, Dict, Iterator, List, Tuple

from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.output_parsers import StrOutputParser
from langchain_core.messages import AIMessage, BaseMessage, HumanMessage
from langchain_core.documents import Document

MAX_HISTORY_TURNS = 6      # last N user/assistant exchanges sent to the LLM
MAX_SESSIONS = 500         # LRU cap so memory can't grow without bound
SNIPPET_CHARS = 300


@dataclass
class RAGResponse:
    answer: str
    sources: List[Dict[str, Any]]
    context_chunks: List[Document] = field(default_factory=list)


def format_docs(docs: List[Document]) -> str:
    """Number each chunk so the model can cite it as [n]."""
    return "\n\n".join(f"[{i}] {doc.page_content}" for i, doc in enumerate(docs, 1))


def build_sources(docs: List[Document]) -> List[Dict[str, Any]]:
    """One entry per context chunk; `index` matches the [n] markers in the answer."""
    sources = []
    for i, doc in enumerate(docs, 1):
        meta = doc.metadata or {}
        url = meta.get("source_url") or (meta.get("source") if str(meta.get("source", "")).startswith("http") else None)
        title = meta.get("source_file") or meta.get("title") or url or meta.get("source") or "Knowledge base"
        page = meta.get("page")
        text = " ".join(doc.page_content.split())
        sources.append({
            "index": i,
            "title": str(title),
            "url": url,
            "page": (int(page) + 1) if isinstance(page, int) else None,
            "snippet": text[:SNIPPET_CHARS] + ("..." if len(text) > SNIPPET_CHARS else ""),
        })
    return sources


class RAGChain:
    """RAG chain using Groq LLM with per-session conversation memory."""

    def __init__(self, llm_model: str, retriever, groq_api_key: str):
        self.llm = ChatGroq(model=llm_model, api_key=groq_api_key, temperature=0.7)
        self.condenser_llm = ChatGroq(model=llm_model, api_key=groq_api_key, temperature=0)
        self.retriever = retriever
        self._chat_histories: "OrderedDict[str, List[BaseMessage]]" = OrderedDict()
        self._lock = threading.Lock()
        self._setup_chain()

    def _setup_chain(self):
        prompt = ChatPromptTemplate.from_messages([
            ("system",
             "You are a helpful AI assistant specialized in machine learning.\n"
             "Answer using the numbered context passages below. Cite the passages you rely on "
             "inline as [1], [2], etc. If the context does not contain the answer, say so "
             "plainly, then answer from general knowledge and mark that part as not from the sources.\n\n"
             "Context:\n{context}"),
            MessagesPlaceholder("history"),
            ("human", "{question}"),
        ])
        self.chain = prompt | self.llm | StrOutputParser()

        condense_prompt = ChatPromptTemplate.from_messages([
            ("system",
             "Rewrite the user's latest message as one standalone search query, using the "
             "conversation for context (resolve pronouns like 'it' or 'that'). "
             "Output only the query, nothing else."),
            MessagesPlaceholder("history"),
            ("human", "{question}"),
        ])
        self.condense_chain = condense_prompt | self.condenser_llm | StrOutputParser()

    # --- history ---

    def _get_history(self, session_id: str) -> List[BaseMessage]:
        with self._lock:
            if session_id not in self._chat_histories:
                return []
            self._chat_histories.move_to_end(session_id)
            return list(self._chat_histories[session_id])

    def _append_turn(self, session_id: str, question: str, answer: str):
        with self._lock:
            history = self._chat_histories.setdefault(session_id, [])
            history.extend([HumanMessage(content=question), AIMessage(content=answer)])
            del history[:-2 * MAX_HISTORY_TURNS]
            self._chat_histories.move_to_end(session_id)
            while len(self._chat_histories) > MAX_SESSIONS:
                self._chat_histories.popitem(last=False)

    def clear_session(self, session_id: str):
        with self._lock:
            self._chat_histories.pop(session_id, None)

    # --- retrieval ---

    def _retrieve(self, question: str, history: List[BaseMessage]) -> List[Document]:
        """Condense follow-ups into a standalone query (only when history exists)."""
        search_query = question
        if history:
            try:
                condensed = self.condense_chain.invoke({"history": history[-4:], "question": question}).strip()
                if condensed:
                    search_query = condensed
            except Exception as e:
                print(f"⚠️ Condense step failed, using raw question: {e}")
        return self.retriever.invoke(search_query)

    # --- public API ---

    def query(self, question: str, session_id: str = "default") -> RAGResponse:
        history = self._get_history(session_id)
        docs = self._retrieve(question, history)
        answer = self.chain.invoke({"context": format_docs(docs), "history": history, "question": question})
        self._append_turn(session_id, question, answer)
        return RAGResponse(answer=answer, sources=build_sources(docs), context_chunks=docs)

    def stream(self, question: str, session_id: str = "default") -> Iterator[Tuple[str, Any]]:
        """Yield ("sources", [...]), then ("token", str)*, then ("done", full_answer)."""
        history = self._get_history(session_id)
        docs = self._retrieve(question, history)
        yield "sources", build_sources(docs)

        parts: List[str] = []
        for token in self.chain.stream({"context": format_docs(docs), "history": history, "question": question}):
            if token:
                parts.append(token)
                yield "token", token
        answer = "".join(parts)
        self._append_turn(session_id, question, answer)
        yield "done", answer
