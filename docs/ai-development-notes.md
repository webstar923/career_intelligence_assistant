# AI-assisted development notes

## What AI assistance was useful for

- Generating a first-pass project scaffold and repetitive UI mechanics.
- Brainstorming test cases around file uploads, multi-job ambiguity and unsupported skill claims.
- Reviewing regular expressions and suggesting a safer word-boundary rule for short technologies such as `Go`.
- Identifying documentation areas expected in an AI/RAG assessment.

## What required manual decisions or revision

- **Scope:** I chose deterministic retrieval and answer composition over an LLM-first chat experience so the prototype runs without vendor keys and makes claims that can be checked.
- **Skill score:** I rejected any proposed “AI confidence” score. The application calls it a recognised skill-coverage signal and exposes the matching terms.
- **Architecture:** I kept one FastAPI service plus static assets rather than introducing a separate SPA build system, message queue or vector database in the starter build.
- **Copy:** I rewrote explanatory copy to make limitations clear and avoid presenting an employment recommendation as fact.

## Verification loop

1. Test expected skill matching and gaps with fixed resume/job fixtures.
2. Test the upload → analysis → question round trip through the FastAPI API.
3. Manually inspect source excerpts returned for each question.
4. Verify that the assistant asks for job selection when more than one posting is present.
5. Run the app with sample files and check that no claim appears without a matching source excerpt.

## What I would ask an autonomous coding agent to do next

- Create a small labelled evaluation harness for taxonomy matching and citation entailment.
- Add typed persistence with SQLAlchemy/Alembic and session-expiry cleanup.
- Implement an optional LLM provider with strict output schema validation and prompt-injection tests.
- Add browser-level tests for upload, analysis, job switching and question answers.
