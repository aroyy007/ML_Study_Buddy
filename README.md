<div align="center">

# ML Study Buddy

**Machine learning answers you can check.**
Ask by text, voice or photo. Every answer cites the textbook or paper it came from.

[**Live app**](https://ml-study-buddy.vercel.app) · [API health](https://ar-ray007-ml-study-buddy.hf.space/health) · [Report a bug](https://github.com/aroyy007/ML_Study_Buddy/issues)

![Next.js](https://img.shields.io/badge/Next.js-15-191C20?logo=nextdotjs&logoColor=F3F6F4)
![React](https://img.shields.io/badge/React-19-191C20?logo=react&logoColor=F3F6F4)
![FastAPI](https://img.shields.io/badge/FastAPI-backend-191C20?logo=fastapi&logoColor=F3F6F4)
![LangChain](https://img.shields.io/badge/LangChain-RAG-191C20?logo=langchain&logoColor=F3F6F4)
![Groq](https://img.shields.io/badge/Groq-inference-191C20)
![License](https://img.shields.io/badge/license-MIT-191C20)

<img src="docs/workflow.gif" alt="Animated walkthrough: landing page, asking a question, streamed answer with numbered citations and sources" width="860">

</div>

## What it does

ML Study Buddy is a retrieval-augmented (RAG) study assistant. It searches a library of **61,242 passages** from machine learning textbooks and papers, then writes an answer that points back to the passages it used.

- **Cited answers.** Numbered chips like `[1]` link to the exact source, with title, page and snippet.
- **Three ways to ask.** Type, speak (Whisper speech-to-text), or upload a photo of notes or a diagram.
- **Streaming.** Sources arrive first, then the answer streams in word by word.
- **Follow-ups that work.** Each chat keeps recent history, and follow-up questions are rewritten into standalone searches.
- **Read aloud, copy, try again.** Per-answer actions, plus saved chat history in the browser.
- **Light and dark.** Monochrome design in Frost Black `#191C20` and `#F3F6F4`.

## How it works

<div align="center">
<img src="docs/landing.png" alt="Landing page" width="48%"> <img src="docs/chat.png" alt="Chat page with a cited answer" width="48%">
</div>

```mermaid
flowchart LR
    U([Student]) -->|text| Q[Question]
    U -->|voice| W[Whisper STT]
    U -->|photo| V[Vision model]
    W --> Q
    V --> Q
    Q --> C[Condense follow-up<br/>using chat history]
    C --> E[Embed query<br/>all-MiniLM-L6-v2]
    E --> F[(FAISS index<br/>61,242 passages)]
    F -->|top-K passages| P[Numbered context]
    P --> L[gpt-oss-120b on Groq]
    L -->|SSE: sources, token, done| UI[Chat UI<br/>citation chips]
```

1. **Input.** Voice is transcribed with Groq Whisper; images are read by a Groq vision model, so everything becomes a text question.
2. **Condense.** A follow-up such as "why does that happen?" is rewritten into a standalone question using the last 6 turns.
3. **Retrieve.** The question is embedded and matched against the FAISS index.
4. **Generate.** The LLM answers only from the numbered passages and cites them as `[n]`.
5. **Stream.** The API sends `sources`, then `token` events, then `done` over Server-Sent Events. The UI turns `[n]` into clickable chips.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | Next.js 15 (App Router, Turbopack), React 19, Tailwind CSS v4, Radix UI, Font Awesome Free icons |
| Backend | FastAPI, Uvicorn, LangChain (LCEL), FAISS |
| Models | `openai/gpt-oss-120b` (answers), `whisper-large-v3-turbo` (speech), `qwen/qwen3.8-27b` (images), `all-MiniLM-L6-v2` (embeddings) |
| Hosting | Vercel (frontend), Hugging Face Spaces with Docker (backend) |

Model names are set with environment variables, so you can swap them without code changes.

## Retrieval quality

Fine-tuning the embeddings with synthetic queries and contrastive learning improved retrieval on a held-out set (`notebook/ML_RAG_System_v2_FineTuned.ipynb`):

| Metric @5 | Baseline | Fine-tuned | Change |
|---|---|---|---|
| Recall | 0.227 | 0.413 | +82% |
| MRR | 0.160 | 0.258 | +62% |
| NDCG | 0.177 | 0.296 | +68% |

The deployed index uses the base `all-MiniLM-L6-v2` model. For a quick check after any change, run the golden-set eval (30 questions):

```bash
cd backend
python eval/run_eval.py             # retrieval hit rate, free
python eval/run_eval.py --answers   # also checks answers cite sources (uses Groq quota)
```

## Quick start

**You need:** Node.js 18+, Python 3.9+, and a free [Groq API key](https://console.groq.com).

```bash
git clone https://github.com/aroyy007/ML_Study_Buddy.git
cd ML_Study_Buddy
```

**Backend** (http://localhost:8000, docs at `/docs`)

```bash
cd backend
python3 -m venv venv
./venv/bin/pip install -r requirements.txt
cp .env.example .env        # then set GROQ_API_KEY
./venv/bin/python run.py
```

**Frontend** (http://localhost:3000), in a second terminal from the project root

```bash
npm install
npm run dev
```

## Configuration

Backend settings live in `backend/.env` (see `backend/.env.example`):

| Variable | Purpose | Default |
|---|---|---|
| `GROQ_API_KEY` | Groq access (required) | none |
| `LLM_MODEL` | Answer model | `openai/gpt-oss-120b` |
| `WHISPER_MODEL` | Speech-to-text | `whisper-large-v3-turbo` |
| `VISION_MODEL` | Image reading | `qwen/qwen3.8-27b` |
| `ALLOWED_ORIGINS` | Frontend URLs allowed by CORS (comma separated) | `http://localhost:3000` |
| `ADMIN_TOKEN` | Enables `POST /upload` when set | empty (disabled) |
| `RATE_LIMIT_PER_MINUTE` | Per-IP limit on question endpoints | `30` |

The frontend reads `NEXT_PUBLIC_API_URL` (defaults to `http://localhost:8000`).

## API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Status and index state |
| `POST` | `/query` | Question in, answer and numbered sources out |
| `POST` | `/query/stream` | Same, streamed over SSE (`sources`, `token`, `done`, `error`) |
| `POST` | `/query-image` | Photo plus optional question |
| `POST` | `/transcribe` | Audio to text |
| `POST` | `/upload` | Add a PDF (needs `X-Admin-Token`) |
| `DELETE` | `/session/{id}` | Clear a chat's history |

```bash
curl -N -X POST http://localhost:8000/query/stream \
  -H "Content-Type: application/json" \
  -d '{"question": "What is gradient descent?", "session_id": "demo"}'
```

## Deployment

**Backend on Hugging Face Spaces (Docker).** Create a Docker Space and upload `Dockerfile`, `app.py`, `requirements-hf.txt`, `README-HF.md` and `backend/` (with `backend/faiss_index/`). In **Settings → Variables and secrets** set `GROQ_API_KEY`, `ALLOWED_ORIGINS` (your frontend URL, required), `LLM_MODEL`, `VISION_MODEL`, and optionally `ADMIN_TOKEN`.

**Frontend on Vercel.** Import the repo and set `NEXT_PUBLIC_API_URL` to your Space URL. Merging to `main` deploys.

Free Spaces sleep after about 48 hours without traffic. A monitor that pings `/health` every few minutes keeps it awake.

## Project structure

```
├── src/                      Next.js app
│   ├── app/                  Landing page, /chat, layout, theme
│   ├── components/           Chat UI, landing sections, icons, brand
│   ├── hooks/useChatStorage  Saved chats
│   └── lib/api.ts            Streaming client
├── backend/
│   ├── main.py               FastAPI routes, CORS, rate limiting
│   ├── config.py             Settings from environment
│   ├── rag/chain.py          Condense, retrieve, generate, stream
│   ├── voice/stt.py          Whisper speech-to-text
│   ├── vision/extractor.py   Image reading
│   ├── eval/                 Golden set and eval script
│   ├── tests/                API and chain tests
│   └── faiss_index/          Vector index
├── notebook/                 RAG build and embedding fine-tuning
├── Dockerfile, app.py        Hugging Face Space entry
└── docs/                     README images
```

## Security notes

- CORS only allows the origins in `ALLOWED_ORIGINS`; question and transcription endpoints are rate limited per IP.
- `/upload` is off unless `ADMIN_TOKEN` is set.
- The FAISS index loads with `allow_dangerous_deserialization=True` (pickle). Only load an `index.pkl` you built yourself.
- Answers can be wrong. Check the cited sources.

## Contributing

Fork, create a branch, commit, and open a pull request. Run `npm run lint` and `backend/venv/bin/python -m pytest backend/tests` first.

## License

MIT. See [LICENSE](LICENSE).

## Acknowledgments

[Groq](https://groq.com) for fast inference, [Hugging Face](https://huggingface.co) for models and hosting, [LangChain](https://www.langchain.com), [FAISS](https://github.com/facebookresearch/faiss), [Next.js](https://nextjs.org) and [FastAPI](https://fastapi.tiangolo.com). Icons by [Font Awesome Free](https://fontawesome.com) (CC BY 4.0).
