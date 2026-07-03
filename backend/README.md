# FastAPI backend

The backend is API-only. It receives uploaded resume/job documents, parses them, calculates deterministic skill-overlap signals, retrieves relevant source chunks, and returns grounded answers with citations.

## Run

```bash
pip install -r requirements.txt
uvicorn backend.app.main:app --reload --port 8000
```

Open API documentation at `http://localhost:8000/docs`.

## Main endpoints

- `POST /api/analyze` — accepts one `resume` file and one or more `jobs` files.
- `POST /api/question` — accepts `session_id`, `selected_job_id`, and `question`.
- `GET /health` — basic health check.
