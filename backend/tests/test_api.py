from fastapi.testclient import TestClient

from backend.app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_analyze_and_question_round_trip():
    files = [
        ("resume", ("resume.txt", b"Python FastAPI RAG AWS Docker testing", "text/plain")),
        ("jobs", ("role.txt", b"AI Engineer\nPython FastAPI RAG AWS Docker Kubernetes", "text/plain")),
    ]
    analysis = client.post("/api/analyze", files=files)
    assert analysis.status_code == 200
    body = analysis.json()
    assert body["fits"][0]["score"] >= 0

    answer = client.post(
        "/api/question",
        json={"session_id": body["session_id"], "selected_job_id": "job-1", "question": "What skills am I missing?"},
    )
    assert answer.status_code == 200
    assert "Kubernetes" in answer.json()["answer"]
