# AI-assisted development notes

## What AI assistance was useful for

- Generating a first-pass project scaffold and repetitive UI mechanics.
- Helping divide the browser experience into small React components: document input, role cards, role detail, and Q&A.
- Brainstorming test cases around file uploads, multi-job ambiguity, and unsupported skill claims.
- Reviewing regular expressions and suggesting a safer word-boundary rule for short technologies such as `Go`.
- Identifying documentation areas expected in an AI/RAG assessment.

## What required manual decisions or revision

- **Scope:** I chose deterministic retrieval and answer composition over an LLM-first chat experience so the prototype runs without vendor keys and makes claims that can be checked.
- **Frontend:** I changed the previous vanilla JavaScript UI into a React + Vite client. This gives clearer component boundaries and a more conventional full-stack setup without adding a large UI library.
- **Skill score:** I rejected any proposed “AI confidence” score. The application calls it a recognised skill-coverage signal and exposes the matching terms.
- **Architecture:** React owns the UI state and calls a pure FastAPI API. In local development Vite proxies API calls; in Docker, Nginx serves the built React app and routes `/api` to FastAPI.
- **Copy:** I rewrote explanatory copy to make limitations clear and avoid presenting an employment recommendation as fact.

## Verification loop

1. Test expected skill matching and gaps with fixed resume/job fixtures.
2. Test the upload → analysis → question round trip through the FastAPI API.
3. Run `npm run build` to catch React/Vite compilation errors.
4. Manually inspect source excerpts returned for each question.
5. Verify that the assistant asks for job selection when more than one posting is present.

## What I would ask an autonomous coding agent to do next

- Add React component tests for document upload, role switching, and question submission.
- Create a small labelled evaluation harness for taxonomy matching and citation entailment.
- Add typed persistence with SQLAlchemy/Alembic and session-expiry cleanup.
- Implement an optional LLM provider with strict output schema validation and prompt-injection tests.
