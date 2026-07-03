# Career Intelligence Assistant

A full-stack web application that compares a resume with multiple job descriptions and gives grounded answers about fit, gaps, experience alignment, and interview preparation.

The frontend is built with **React.js + Vite**. The backend is a **FastAPI** service that parses uploaded documents, calculates deterministic skill coverage, retrieves source excerpts, and returns citation-backed answers.

![Application preview](screenshots/dashboard.png)

## Why React

I changed the client to React so the interactive UI has clear, testable component boundaries instead of one large DOM script. The interface is organised around reusable components for document upload, fit cards, selected-role detail, and question-and-answer rendering. React owns browser state; FastAPI owns all document parsing and analysis logic.

## Folder structure

```text
career_intelligence_assistant_react_fullstack/
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI API routes and CORS configuration
│   │   └── services/
│   │       ├── analyzer.py              # skill matching, scoring, Q&A templates
│   │       ├── document_parser.py       # TXT/MD/PDF/DOCX extraction
│   │       ├── retrieval.py             # chunking and TF-IDF retrieval
│   │       └── skill_taxonomy.py        # explicit skill aliases
│   ├── tests/                           # unit and API tests
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/client.js                # typed API boundary in one place
│   │   ├── components/                  # small reusable React components
│   │   ├── App.jsx                      # application state and orchestration
│   │   ├── main.jsx                     # React entry point
│   │   └── styles.css                   # responsive application styles
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js                   # local API proxy
│   ├── nginx.conf                       # production API reverse proxy
│   └── Dockerfile
├── docs/
│   └── ai-development-notes.md
├── sample-documents/
├── screenshots/
├── docker-compose.yml
├── Makefile
└── README.md
```

## What it does

1. Upload one resume and one to eight job postings (`.txt`, `.md`, `.pdf`, `.docx`).
2. Extract and normalise the document text in the backend.
3. Identify a small, explicit set of technical and delivery skills.
4. Calculate transparent skill coverage for every role, including matched skills and potential gaps.
5. Answer targeted questions with retrieved supporting excerpts from the resume and selected job posting.
6. Render source evidence directly in the React UI.

The score is **not** a hiring prediction. It is an explainable measure of recognised skill overlap.

## Quick start

### Prerequisites

- Python 3.11+
- Node.js 20+

### 1. Start the FastAPI backend

```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r backend/requirements.txt
uvicorn backend.app.main:app --reload --port 8000
```

The API runs at `http://localhost:8000`. API docs are available at `http://localhost:8000/docs`.

### 2. Start the React frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

Vite proxies `/api` requests to FastAPI on port `8000`, so no frontend environment variable is needed in local development.

### Tests and production frontend build

```bash
pytest -q
cd frontend && npm run build
```

### Docker

```bash
docker compose up --build
```

Open `http://localhost:5173`. The Docker version builds the React app, serves it via Nginx, and reverse-proxies `/api` to FastAPI.

## Architecture

```text
React + Vite client
  ├── document upload state
  ├── fit comparison UI
  ├── selected-role state
  └── citation-backed Q&A UI
          │ HTTP (multipart / JSON)
          ▼
FastAPI API
  ├── document parsing and validation
  ├── deterministic skill extraction
  ├── TF-IDF retrieval over source chunks
  ├── grounded answer composition
  └── in-memory analysis session store
          │
          ▼
Citations returned to React
```

### Development and container routing

- **Local development:** React uses the Vite proxy, so browser requests to `/api` are forwarded to `localhost:8000`.
- **Docker:** Nginx serves the static React build and forwards `/api` and `/health` to the backend container.
- **API:** FastAPI is no longer responsible for serving frontend files; it is a clean API-only service.

## RAG / LLM approach and decisions

### Final prototype choice

For the time-boxed version, the app uses local deterministic retrieval:

- **Chunking:** sentence-aware chunks of about 700 characters with overlap.
- **Retrieval:** `TfidfVectorizer` with cosine similarity.
- **LLM:** no required external LLM. The assistant uses grounded templates and citations.
- **Vector DB:** none in the prototype. I would start with Postgres + pgvector in production.
- **Orchestration:** plain Python functions, because LangChain/LlamaIndex would add unnecessary abstraction at this size.

I considered OpenAI embeddings and a GPT-style answer layer, but skipped it for the first build. The highest-risk issue is hallucinating or overstating a candidate’s experience, so I prioritised deterministic evidence and testability.

## Prompt and context management for a production LLM layer

An LLM-enabled version should receive only:

1. the user question;
2. the selected job ID;
3. structured fit data; and
4. top retrieved resume/job chunks with source IDs.

The system prompt should require citations, refuse unsupported claims, treat uploaded documents as untrusted data, and separate facts from recommendations.

## Guardrails, quality, and observability

Implemented:

- Uploaded/provided documents only.
- Supported file types and upload-size limit.
- Deterministic scoring.
- Evidence snippets returned with every answer.
- Job selection required when the question is ambiguous.
- Clear UI copy that the score is not a hiring prediction.
- React build check and backend tests.

Production additions:

- Authentication and tenant isolation.
- Document encryption, deletion, retention, and malware scanning.
- Prompt-injection and unsupported-claim checks.
- OpenTelemetry traces for parsing, retrieval, model calls, answer validation, latency, and cost.
- Evaluation set for retrieval quality, citation accuracy, and hallucination rate.

## Engineering standards followed

- React components with a single API client module.
- Backend/frontend separation.
- Typed Python domain models.
- Clear service boundaries.
- API and unit tests.
- Dockerfile and Docker Compose for the two services.
- Minimal dependencies.
- No required secret to run the app.

Skipped due to time:

- Database persistence.
- Auth.
- Production CI/CD.
- Full React browser tests.
- Full PDF/DOCX edge-case handling.
- Comprehensive skill ontology.

## Productionising for AWS / GCP / Azure / Cloudflare

A production system should separate document processing from the request path:

```text
React / Mobile Client
  │
CDN + WAF + identity provider
  │
API service
  ├── Postgres: tenants, metadata, analysis versions, feedback
  ├── Object storage: encrypted source documents
  ├── Queue + workers: parsing, OCR, chunking, embedding, malware scan
  ├── pgvector / hybrid search index
  ├── LLM gateway: policy, spend controls, prompt versions, fallbacks
  └── Observability: OpenTelemetry traces, audit logs, model/retrieval metrics
```

Example AWS shape: CloudFront + React frontend, ECS/Fargate FastAPI backend, S3 for uploads, RDS Postgres + pgvector, SQS workers, Secrets Manager, CloudWatch/OpenTelemetry, and Bedrock/OpenAI through a controlled gateway.

## How I used AI coding tools

I would use coding assistants for scaffolding, repetitive UI/CSS, test suggestions, and edge-case brainstorming. I would not blindly accept generated architecture text or claims about the product. For this assessment, the important parts to own manually are scope, trade-offs, reliability decisions, and final documentation.

My rules:

- Ask for small, reviewable changes.
- Run tests after generated changes.
- Review deterministic scoring and claims carefully.
- Reject unnecessary abstractions and vendor dependencies.
- Rewrite README content in my own voice.

## What I would add with more time

1. Persist analyses and documents per authenticated user.
2. Add OCR and section-aware extraction.
3. Add hybrid semantic retrieval and a real embedding model.
4. Add a strict JSON-schema LLM layer with validation.
5. Let users correct skills and add seniority/recency information.
6. Add downloadable fit reports and interview plans.
7. Add CI/CD, deployment IaC, observability, and evaluation dashboards.

## Known limitations

- Skill matching is taxonomy-based and can miss synonyms.
- Scanned PDFs need OCR.
- Sessions are in memory and disappear after restart.
- The app cannot verify whether resume claims are true.
- Fit score does not measure seniority, communication, culture, visa status, or hiring likelihood.
