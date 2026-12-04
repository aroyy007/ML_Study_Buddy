import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from langchain_core.documents import Document
from langchain_core.messages import AIMessage
from langchain_core.runnables import RunnableLambda

from rag.chain import RAGChain, MAX_HISTORY_TURNS, build_sources, format_docs


class FakeRetriever:
    def __init__(self):
        self.queries = []

    def invoke(self, q):
        self.queries.append(q)
        return [Document(page_content="Gradient descent minimizes a loss.", metadata={"source_file": "ml.pdf", "page": 2}),
                Document(page_content="x" * 500, metadata={"source_url": "https://example.com/a"})]


def make_chain():
    chain = RAGChain.__new__(RAGChain)
    import threading
    from collections import OrderedDict
    chain.seen_prompts = []

    def fake_llm(prompt_value):
        chain.seen_prompts.append(prompt_value.to_messages())
        return AIMessage(content="Answer [1]")

    chain.llm = RunnableLambda(fake_llm)
    chain.condenser_llm = RunnableLambda(lambda pv: AIMessage(content="standalone query"))
    chain.retriever = FakeRetriever()
    chain._chat_histories = OrderedDict()
    chain._lock = threading.Lock()
    chain._setup_chain()
    return chain


def test_history_is_sent_and_isolated_per_session():
    c = make_chain()
    c.query("What is GD?", "a")
    c.query("Explain it simpler", "a")
    c.query("Unrelated", "b")
    second = [m.content for m in c.seen_prompts[1]]
    assert "What is GD?" in second and "Answer [1]" in second     # session a remembers
    third = [m.content for m in c.seen_prompts[2]]
    assert "What is GD?" not in third                              # session b is isolated


def test_followup_is_condensed_but_first_question_is_not():
    c = make_chain()
    c.query("What is GD?", "s")
    c.query("Explain it simpler", "s")
    assert c.retriever.queries == ["What is GD?", "standalone query"]


def test_history_is_capped_and_clearable():
    c = make_chain()
    for i in range(MAX_HISTORY_TURNS + 4):
        c.query(f"q{i}", "s")
    assert len(c._chat_histories["s"]) == 2 * MAX_HISTORY_TURNS
    c.clear_session("s")
    assert "s" not in c._chat_histories


def test_sources_are_numbered_with_snippets():
    docs = FakeRetriever().invoke("q")
    src = build_sources(docs)
    assert [s["index"] for s in src] == [1, 2]
    assert src[0]["title"] == "ml.pdf" and src[0]["page"] == 3
    assert src[1]["url"] == "https://example.com/a" and src[1]["snippet"].endswith("...")
    assert format_docs(docs).startswith("[1] Gradient")


def test_stream_yields_sources_tokens_done():
    c = make_chain()
    events = list(c.stream("What is GD?", "s"))
    kinds = [k for k, _ in events]
    assert kinds[0] == "sources" and kinds[-1] == "done" and "token" in kinds
    assert events[-1][1] == "Answer [1]"
    assert len(c._chat_histories["s"]) == 2
