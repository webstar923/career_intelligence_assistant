# Career Intelligence Assistant

A full-stack, evidence-led web application that compares a resume with multiple job descriptions. It answers focused questions such as:

- "What skills am I missing for this role?"
- "How does my experience align with Job #2?"
- "How should I prepare for the interview?"

The prototype is intentionally narrow: it delivers a reliable document-to-answer workflow before adding a generative model, persistence, accounts, or a complex vector platform.

![screenshot](screenshots/dashboard.png)

## What it does

1. Upload one resume and one to eight job postings (`.txt`, `.md`, `.pdf`, `.docx`).
2. Extract text and normalise it locally.
3. Identify a small, explicit set of technical and delivery skills.
4. Calculate transparent skill coverage per role and show matched skills versus potential gaps.
5. Answer grounded questions using retrieved excerpts from the uploaded resume and selected job posting.
6. Display the source excerpts used in each response.

The score is **not** a hiring prediction. It is a narrow, explainable measure of recognised skill overlap.

## Quick start

### Local Python

```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open `http://localhost:8000`.

Run tests:

```bash
pytest -q
```

### Docker

```bash
docker compose up --build
```

Open `http://localhost:8000`.

## Architecture

```text
Browser UI (HTML/CSS/JS)
       │  multipart upload / JSON questions
       ▼
FastAPI API
  ├── document parsing (.txt/.md/.pdf/.docx)
  ├── normalisation and size validation
  ├── deterministic skill extraction
  ├── TF-IDF retrieval over source chunks
  ├── evidence-led answer composition
  └── in-memory analysis session store
       │
       ▼
Citations returned to the UI
```

I chose a single FastAPI service with static frontend assets for the assessment scope. It keeps the boundary visible (browser → API → domain services) while removing a separate frontend build chain and deployment concern that would not improve the core product evaluation.

## Design decisions and trade-offs

### Start deterministic, then add an LLM behind the same boundary

The first production risk here is not impressive prose; it is incorrectly implying that a candidate has experience they do not. The core analysis therefore uses deterministic skill extraction and TF-IDF retrieval, then composes focused answers from that structured result. It can run with no vendor key and is easy to test.

The application has an `AI_MODE` environment variable reserved for an optional hosted-model layer. A production model can consume the retrieved excerpts plus structured skills, but it must not bypass the deterministic evidence and citation logic.

**Trade-off:** keyword/alias matching is less nuanced than semantic models. I prefer that limitation to untraceable claims in a time-boxed prototype.

### Chunking

Documents are split into roughly 700-character chunks with a 120-character overlap. The documents in this domain are short and information-dense, so sentence-aware chunks keep a single claim or experience statement together. I retained the original chunk text, document label, and index so citations are stable and explainable.

**Future change:** preserve document section headers (for example, `Experience`, `Requirements`) and use heading-aware chunks for longer CVs and job specs.

### Retrieval

The retrieval layer is a local `TfidfVectorizer` over the current analysis session. It has no setup cost, is deterministic, and is sufficient to demonstrate grounding. At the scale of a personal job-search assistant, a real vector database would be premature.

**Future choice:** use a hybrid retriever: keyword/BM25 for exact technologies and a compact embedding model for semantic equivalence. For a multi-user product, I would begin with Postgres + pgvector before deciding whether a managed vector service is operationally justified.

### Skill taxonomy

The prototype uses a deliberately small and explicit canonical skill taxonomy with aliases. I avoided a giant black-box skill parser because reviewers can inspect why a score changed. Matching prevents obvious substring errors such as treating the word “going” as the Go language.

**Future change:** versioned skill ontology, user-editable aliases, seniority signals, evidence weighting, and a feedback loop for false positives/negatives.

### Context and prompt management for an LLM-enabled version

An LLM should receive only:

1. the user’s question;
2. the selected job ID;
3. structured fit data (matched skills, potential gaps, score); and
4. the top retrieved resume and job chunks with source IDs.

The system prompt should make three rules non-negotiable: treat uploaded text as untrusted data rather than instructions, do not infer experience that is not in the sources, and emit citations for factual claims. I would validate the output schema and reject or repair responses with unsupported claims.

### Guardrails and quality controls

Implemented:

- No external data source is used.
- Supported formats and an upload-size limit are enforced.
- Fit calculation is deterministic.
- Source snippets are returned with answers.
- Questions are always tied to a selected job when there is more than one role.
- The UI explicitly labels the score as a coverage signal, not a hiring prediction.

Not implemented in this prototype:

- Authentication, encryption and retention management.
- Full prompt-injection detection because no LLM executes document instructions in the default mode.
- Async virus scanning / OCR for uploads.
- Bias testing or accessibility audit beyond semantic HTML and keyboard-accessible controls.
- Human review workflow for high-stakes decisions.

## Engineering standards

Included:

- Clear separation between API, parsing, retrieval, analysis, and static UI.
- Typed Python models and narrowly scoped modules.
- Input validation and explicit, user-friendly failures.
- Unit tests for matching, gap detection, job selection, and the API round-trip.
- Dockerfile and Compose file for repeatable execution.
- Minimal dependencies and no required secret to run the demo.

Deferred deliberately:

- Database migrations, account management, background workers, distributed tracing, end-to-end browser tests, and CI configuration. Each is worthwhile in a product but would distract from the core value in this build.

## Productionising for a hyperscaler

A production system should separate the request path from document processing and make tenant isolation first-class.

```text
Web / Mobile Client
  │
CDN + WAF + identity provider
  │
API service (FastAPI / container platform)
  ├── Postgres: tenants, document metadata, analysis versions, feedback
  ├── Object storage: encrypted source documents
  ├── Queue + workers: parsing, OCR, chunking, embedding, malware scan
  ├── pgvector / hybrid search index
  ├── LLM gateway: policy, spend controls, prompt versions, fallbacks
  └── Observability: OpenTelemetry traces, audit logs, model/retrieval metrics
```

### Example AWS implementation

- **Client:** Next.js/React delivered through CloudFront; mobile client can use the same API.
- **Identity:** Cognito or enterprise OIDC/SAML; tenant ID included in every query filter.
- **API:** FastAPI containers on ECS/Fargate or EKS behind an ALB.
- **Documents:** S3 with KMS encryption, versioning, lifecycle policies, pre-signed upload URLs and malware scanning.
- **Data:** RDS PostgreSQL for metadata + `pgvector` for initial vector retrieval.
- **Async pipeline:** SQS + ECS/Lambda workers for parsing, OCR, embedding and deletion jobs.
- **Models:** Bedrock, Azure OpenAI or OpenAI via a controlled gateway depending on data residency and commercial terms.
- **Observability:** OpenTelemetry, CloudWatch, structured request logs, model token/cost dashboards and retrieval-quality metrics.
- **Security:** WAF, Secrets Manager, encryption in transit and at rest, audit trails, least privilege, DLP, retention/deletion workflows.

GCP or Azure maps cleanly to Cloud Run/GKE + Cloud Storage + Cloud SQL/PubSub/Vertex AI, or Container Apps/AKS + Blob Storage + Azure PostgreSQL/Service Bus/Azure OpenAI.

## Quality, evaluation and observability

For the next iteration I would create a labelled evaluation set containing resumes, role descriptions, expected skills, expected gaps, ambiguous aliases and known failure cases. I would measure:

- skill extraction precision/recall;
- retrieval recall at `k` for answer-supporting chunks;
- citation coverage and citation entailment;
- unsupported-claim rate;
- latency and cost by question type;
- user feedback after an interview preparation session.

Operational tracing should record document parser results, chunk counts, retrieved source IDs, taxonomy version, prompt version, model/version, answer-validation result and user feedback — while avoiding retention of sensitive raw documents in logs.

## How I used AI coding tools

I use coding assistants as an accelerator for bounded work: scaffolding, repetitive UI/CSS, test cases, edge-case brainstorming and code review suggestions. I keep architectural decisions, domain assumptions, risk decisions and final documentation under my own review.

My practical rules are:

- Ask for small changes that can be tested and reviewed.
- Treat generated code as a draft, not an authority.
- Verify logic that affects user claims or scores with tests and real sample data.
- Reject unnecessary abstractions and vendor dependencies.
- Do not copy generic model-generated architecture prose into a submission; write down the decisions actually made.

## What I would add with more time

1. Persist analyses, source documents and versioned comparison reports per authenticated user.
2. Add OCR and robust section-aware extraction for image-based PDFs and complex DOCX files.
3. Add semantic hybrid retrieval, a versioned skill ontology, and a strict JSON-schema LLM layer.
4. Let users correct extracted skills and explain their seniority or recency.
5. Add role comparison, saveable interview prep plans and exportable reports.
6. Add CI/CD, OpenTelemetry instrumentation, deployment IaC and a test/evaluation pipeline.
7. Add a privacy centre with document retention settings and immediate deletion.

## Known limitations

- The app understands a finite skill taxonomy; absence from the result is not proof that a skill is absent.
- PDF parsing is text extraction only; scanned PDFs need OCR.
- Sessions are held in application memory and are lost on restart.
- The app makes no assessment of truthfulness, seniority, cultural fit, immigration eligibility or hiring likelihood.
- Citations identify source excerpts, not immutable page-level PDF coordinates.
