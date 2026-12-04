# ML Study Buddy - AI-Powered Machine Learning Assistant

A comprehensive Retrieval-Augmented Generation (RAG) system designed to help students master machine learning concepts through intelligent document retrieval, voice interaction, and fine-tuned embeddings.

## 🌟 Overview

ML Study Buddy is a full-stack application that combines a **Next.js frontend** with a **FastAPI backend** to create an intelligent study companion. The system uses advanced RAG techniques with fine-tuned embeddings to provide accurate, contextual answers to machine learning questions.

### Key Features

- 📚 **Intelligent Document Processing**: Supports PDFs, images, and web content with OCR capabilities
- 🎤 **Voice Interaction**: Speech-to-text and text-to-speech for hands-free learning
- 🎯 **Fine-Tuned Embeddings**: Custom embedding models optimized for ML domain
- 📊 **Performance Evaluation**: Comprehensive metrics (Recall@K, MRR, NDCG)
- 🌐 **Modern Web Interface**: Responsive React UI with real-time chat
- 🚀 **Production Ready**: Frontend deployed on Vercel

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │   AI Services   │
│   (Next.js)     │◄──►│   (FastAPI)     │◄──►│   (Groq/HF)     │
│                 │    │                 │    │                 │
│ • React UI      │    │ • RAG Pipeline  │    │ • gpt-oss-120b  │
│ • Voice Input   │    │ • Vector Store  │    │ • Whisper STT   │
│ • Chat Interface│    │ • Vision Input  │    │ • Llama 4 Vision│
│ • File Upload   │    │ • SSE Streaming │    │ • (all on Groq) │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 📊 RAG Pipeline

### 1. Document Ingestion
```
Raw Documents → Text Extraction → Chunking → Embedding → Vector Store
     ↓              ↓              ↓          ↓           ↓
• PDFs         • PyMuPDF      • 1000 chars • HuggingFace • FAISS
• Images       • TrOCR        • 200 overlap • all-MiniLM  • Index
• Web Pages    • BeautifulSoup• Recursive   • L6-v2       • Persist
```

### 2. Query Processing
```
User Query → Embedding → Similarity Search → Context Retrieval → LLM Generation
    ↓           ↓            ↓                 ↓               ↓
• Text/Voice • Same Model  • Top-K Results  • Relevant Docs • Groq Llama
• Image OCR  • as Docs     • Cosine Sim     • Metadata      • 3.3 70B
```

### 3. Fine-Tuning Pipeline (v2.0)
```
Documents → Synthetic Queries → Training Pairs → Contrastive Learning → Fine-tuned Model
    ↓            ↓                 ↓               ↓                    ↓
• Chunks    • Groq LLM        • (Q, Doc+, Doc-) • MultipleNegatives  • Better Retrieval
• Metadata  • 3 per doc       • Hard Negatives  • RankingLoss        • +15-25% metrics
```

## 🛠️ Technology Stack

### Frontend (Next.js 15)
- **Framework**: Next.js 15 with App Router
- **UI**: React 19, Tailwind CSS, Radix UI
- **Animations**: Framer Motion
- **State**: React Hooks, Context API
- **Voice**: Web Speech API, MediaRecorder
- **Deployment**: Vercel

### Backend (Python FastAPI)
- **Framework**: FastAPI with Uvicorn
- **RAG**: LangChain, FAISS, HuggingFace
- **LLM**: Groq (`openai/gpt-oss-120b`, configurable via `LLM_MODEL`)
- **Embeddings**: sentence-transformers/all-MiniLM-L6-v2
- **Vision/OCR**: Groq-hosted Llama 4 Scout (`VISION_MODEL`)
- **Voice**: Groq-hosted Whisper (`whisper-large-v3-turbo`); spoken replies use the browser's Web Speech API
- **Deployment**: Local or cloud hosting

### AI Models Used

| Component | Model | Purpose | Why This Model |
|-----------|-------|---------|----------------|
| **LLM** | gpt-oss-120b (Groq) | Answer generation | Fast inference, high quality, free tier |
| **Embeddings** | all-MiniLM-L6-v2 | Document/query encoding | Balanced speed/quality, 384 dimensions |
| **STT** | Whisper large-v3-turbo (Groq) | Speech transcription | Hosted, no local model to load |
| **Vision** | Llama 4 Scout (Groq) | Reading text/diagrams in images | Replaces TrOCR; handles full pages |

## 📁 Project Structure

```
ml-study-buddy/
├── 📁 frontend/
│   ├── 📁 src/
│   │   ├── 📁 app/                 # Next.js App Router
│   │   │   ├── layout.tsx          # Root layout
│   │   │   ├── page.tsx            # Landing page
│   │   │   └── chat/               # Chat interface
│   │   ├── 📁 components/          # React components
│   │   │   ├── ChatInterface.tsx   # Main chat UI
│   │   │   ├── ChatInput.tsx       # Input with voice/file
│   │   │   ├── MessageBubble.tsx   # Message display
│   │   │   ├── VoiceResponseOrb.tsx# Voice visualization
│   │   │   └── ui/                 # Reusable UI components
│   │   ├── 📁 lib/
│   │   │   ├── api.ts              # Backend API calls
│   │   │   └── utils.ts            # Utilities
│   │   └── 📁 hooks/               # Custom React hooks
│   ├── package.json                # Dependencies
│   └── tailwind.config.js          # Styling config
│
├── 📁 backend/
│   ├── main.py                     # FastAPI app entry
│   ├── config.py                   # Configuration
│   ├── 📁 rag/
│   │   ├── chain.py                # RAG chain logic
│   │   └── vector_store.py         # FAISS management
│   ├── 📁 voice/
│   │   └── stt.py                  # Speech-to-text (Groq Whisper)
│   ├── 📁 vision/
│   │   └── extractor.py            # Image understanding (Groq vision)
│   ├── 📁 eval/
│   │   ├── golden_set.json         # 30 ML questions + expected keywords
│   │   └── run_eval.py             # Retrieval hit rate / citation check
│   ├── 📁 faiss_index/             # Vector database
│   └── requirements.txt            # Python dependencies
│
└── 📁 notebook/
    ├── ML_RAG_System_v1_0.ipynb    # Complete RAG system
    └── ML_RAG_System_v2_FineTuned.ipynb # Fine-tuning pipeline
```

## 🔄 Data Flow

### 1. Document Processing Flow
```mermaid
graph TD
    A[Upload Document] --> B{File Type?}
    B -->|PDF| C[PyMuPDF Extract]
    B -->|Image| D[Vision model extract]
    B -->|URL| E[Web Scrape]
    C --> F[Text Chunking]
    D --> F
    E --> F
    F --> G[Generate Embeddings]
    G --> H[Store in FAISS]
    H --> I[Update Index]
```

### 2. Query Processing Flow
```mermaid
graph TD
    A[User Query] --> B{Input Type?}
    B -->|Text| C[Direct Processing]
    B -->|Voice| D[Whisper STT]
    B -->|Image| E[Vision model + Query]
    C --> F[Embed Query]
    D --> F
    E --> F
    F --> G[FAISS Search]
    G --> H[Retrieve Top-K Docs]
    H --> I[Format Context]
    I --> J[Groq LLM]
    J --> K[Generate Response]
    K --> L{Voice Response?}
    L -->|Yes| M[SpeechT5 TTS]
    L -->|No| N[Return Text]
    M --> N
```

### 3. Fine-Tuning Flow (v2.0)
```mermaid
graph TD
    A[Existing Documents] --> B[Generate Synthetic Queries]
    B --> C[Create Training Pairs]
    C --> D[Mine Hard Negatives]
    D --> E[Contrastive Learning]
    E --> F[Fine-tuned Embeddings]
    F --> G[Rebuild FAISS Index]
    G --> H[Evaluate Performance]
    H --> I[Deploy if Better]
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.9+
- Groq API Key (free at [console.groq.com](https://console.groq.com))

### 1. Clone Repository
```bash
git clone https://github.com/aroyy007/ml-study-buddy.git
cd ml-study-buddy
```

### 2. Backend Setup
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your GROQ_API_KEY
python run.py
```

### 3. Frontend Setup
```bash
cd ../
npm install
npm run dev
```

### 4. Access Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## 📈 Performance Metrics

### Baseline vs Fine-Tuned Embeddings

| Metric | Baseline | Fine-tuned | Improvement |
|--------|----------|------------|-------------|
| **Recall@5** | 0.60 | 0.75-0.82 | +15-22% |
| **MRR@5** | 0.40 | 0.55-0.65 | +15-25% |
| **NDCG@5** | 0.45 | 0.60-0.70 | +15-25% |

### Evaluation Metrics Explained

- **Recall@K**: Fraction of queries where relevant document appears in top-K results
- **MRR (Mean Reciprocal Rank)**: Average of 1/rank of first relevant document
- **NDCG@K**: Normalized Discounted Cumulative Gain, considers ranking quality

## 🎯 Fine-Tuning Process

### Why Fine-Tune Embeddings?

1. **Domain Adaptation**: Generic embeddings may not capture ML-specific relationships
2. **Improved Retrieval**: Better semantic understanding of ML concepts
3. **Query-Document Alignment**: Learns to match student questions with relevant content

### Fine-Tuning Pipeline

1. **Synthetic Data Generation**
   - Use Groq LLM to generate 3 queries per document chunk
   - Create (query, positive_document) pairs
   - Generate ~1500 training examples

2. **Contrastive Learning**
   - MultipleNegativesRankingLoss (InfoNCE)
   - In-batch negatives for efficiency
   - Hard negative mining from existing index

3. **Model Training**
   - Base: sentence-transformers/all-MiniLM-L6-v2
   - 3 epochs, batch size 16, learning rate 2e-5
   - Warmup steps: 100

4. **Evaluation & Deployment**
   - Compare metrics on held-out test set
   - Rebuild FAISS index with fine-tuned embeddings
   - A/B test in production

## 🔧 API Endpoints

### Core Endpoints
- `GET /health` - System health check
- `POST /query` - Text-based RAG query (answer + numbered sources)
- `POST /query/stream` - Same, streamed over Server-Sent Events (`sources`, `token`, `done`)
- `POST /query-image` - Image (vision model) + optional question
- `POST /transcribe` - Audio transcription
- `POST /upload` - PDF upload, **requires `X-Admin-Token`** (disabled unless `ADMIN_TOKEN` is set)
- `DELETE /session/{id}` - Clear chat session

### Request/Response Examples

#### Text Query
```bash
curl -X POST "http://localhost:8000/query" \
  -H "Content-Type: application/json" \
  -d '{"question": "What is gradient descent?", "session_id": "user123"}'
```

#### Streaming Query
```bash
curl -N -X POST "http://localhost:8000/query/stream" \
  -H "Content-Type: application/json" \
  -d '{"question": "What is gradient descent?", "session_id": "user123"}'
```

## 🌐 Deployment

### Backend (Hugging Face Spaces)

1. **Create Space** at [huggingface.co/spaces](https://huggingface.co/spaces)
   - Choose **Docker** SDK
   - Hardware: CPU Basic (free) or GPU for faster inference

2. **Upload Files**:
   ```
   app.py                 # Thin entry point; the API lives in backend/main.py
   Dockerfile             # Docker configuration
   requirements-hf.txt    # Python dependencies
   README.md              # Readme for HF Space
   backend/               # Backend modules
   backend/faiss_index/   # Pre-built vector index (Git LFS)
   ```

3. **Set Secrets** (Settings → Repository secrets):
   - `GROQ_API_KEY` - Your Groq API key
   - `ALLOWED_ORIGINS` - your frontend origin, e.g. `https://your-app.vercel.app` (**required**; CORS no longer allows `*`)
   - `ADMIN_TOKEN` - optional, enables `POST /upload`
   - Variables (not secrets): `LLM_MODEL`, `RATE_LIMIT_PER_MINUTE`

4. **Your API URL**: `https://YOUR-USERNAME-your-space-name.hf.space`

### Backend (Local Development)
```bash
cd backend
pip install -r requirements.txt
python run.py
```

### Frontend (Vercel)
```bash
# Deploy to Vercel
vercel --prod
# Set environment variable to your HF Space URL
vercel env add NEXT_PUBLIC_API_URL
```

## 🧪 Development & Testing

### Running Jupyter Notebooks
```bash
# Install Jupyter
pip install jupyter

# Run v1.0 (Complete RAG System)
jupyter notebook notebook/ML_RAG_System_v1_0.ipynb

# Run v2.0 (Fine-Tuning Pipeline)
jupyter notebook notebook/ML_RAG_System_v2_FineTuned.ipynb
```

### Evaluating retrieval quality
```bash
cd backend
python eval/run_eval.py            # retrieval hit rate only (free)
python eval/run_eval.py --answers  # also checks answers cite [n] sources (uses Groq quota)
```
Re-run after changing the model, embeddings, chunking or prompt.

### Security notes
- CORS is limited to `ALLOWED_ORIGINS`; `/query*` and `/transcribe` are rate limited per IP.
- The FAISS index is loaded with `allow_dangerous_deserialization=True` (pickle). Only load an `index.pkl` you built yourself.

### Testing the System
1. **Health Check**: Verify backend is running
2. **Document Upload**: Test PDF/image processing
3. **Text Queries**: Test RAG responses
4. **Voice Features**: Test STT/TTS pipeline
5. **Fine-Tuning**: Run evaluation metrics

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Groq** for fast LLM inference
- **HuggingFace** for open-source models
- **LangChain** for RAG framework
- **FAISS** for efficient vector search
- **Next.js** and **FastAPI** for modern web development


---
