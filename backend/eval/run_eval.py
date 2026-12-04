#!/usr/bin/env python3
"""Retrieval + answer-quality check against backend/eval/golden_set.json.

Retrieval hit rate : does ANY of the top-k chunks contain one of the expected keywords?
Groundedness       : (--answers) does the answer cite [n] and are all cited n valid?
Run from backend/:  python eval/run_eval.py [--answers] [--k 5]
Re-run whenever you change the LLM, embeddings, chunking or prompt.
"""
import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from dotenv import load_dotenv
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

from config import config
from rag import VectorStoreManager, RAGChain


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--k", type=int, default=config.top_k_results)
    ap.add_argument("--answers", action="store_true", help="also generate answers (uses Groq quota)")
    args = ap.parse_args()

    cases = json.loads((Path(__file__).parent / "golden_set.json").read_text())
    vs = VectorStoreManager(config.embedding_model, config.faiss_index_path)
    if not vs.load_index():
        sys.exit("No index found")
    retriever = vs.get_retriever({"k": args.k})
    chain = RAGChain(config.llm_model, retriever, config.groq_api_key) if args.answers else None

    hits = cited = valid = 0
    for i, case in enumerate(cases, 1):
        docs = retriever.invoke(case["q"])
        text = " ".join(d.page_content for d in docs).lower()
        hit = any(k.lower() in text for k in case["keywords"])
        hits += hit
        line = f"{i:>2}. {'HIT ' if hit else 'MISS'} {case['q']}"
        if chain:
            ans = chain.query(case["q"], f"eval-{i}").answer
            nums = {int(n) for n in re.findall(r"\[(\d+)\]", ans)}
            has = bool(nums)
            ok = has and all(1 <= n <= len(docs) for n in nums)
            cited += has
            valid += ok
            line += f"  | cites: {'yes' if has else 'NO'}{'' if ok or not has else ' (invalid ref)'}"
        print(line)

    n = len(cases)
    print(f"\nRetrieval hit rate @k={args.k}: {hits}/{n} = {hits / n:.0%}")
    if chain:
        print(f"Answers with citations: {cited}/{n} = {cited / n:.0%}; all refs valid: {valid}/{n}")


if __name__ == "__main__":
    main()
