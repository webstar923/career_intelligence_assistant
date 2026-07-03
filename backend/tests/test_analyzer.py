from backend.app.services.analyzer import JobDocument, answer_question, create_analysis, extract_skills


RESUME = """Senior AI engineer. I build Python FastAPI services with React, AWS, Docker,
RAG, OpenAI APIs, embeddings, PostgreSQL, testing and observability."""
JOB = """AI Engineer. Requires Python, FastAPI, RAG, embeddings, vector databases,
AWS, Docker, observability, testing and Kubernetes."""


def test_extract_skills_handles_short_go_without_false_positive():
    assert "Go" not in extract_skills("I am going to build a product")
    assert "Go" in extract_skills("Implemented a service using Golang")


def test_analysis_finds_match_and_gap():
    session = create_analysis(RESUME, [JobDocument(id="job-1", title="AI Engineer", text=JOB)])
    fit = session.fits[0]
    assert "Python" in fit.matched_skills
    assert "Vector Databases" in fit.missing_skills
    assert "Kubernetes" in fit.missing_skills
    assert fit.score > 0


def test_missing_skill_answer_contains_citations():
    session = create_analysis(RESUME, [JobDocument(id="job-1", title="AI Engineer", text=JOB)])
    response = answer_question(session, "What skills am I missing for this role?", "job-1")
    assert "Vector Databases" in response["answer"]
    assert response["citations"]


def test_targeted_job_number_works_when_multiple_jobs():
    session = create_analysis(
        RESUME,
        [
            JobDocument(id="job-1", title="AI Engineer", text=JOB),
            JobDocument(id="job-2", title="Backend", text="Requires Java, Spring Boot, Kafka and Kubernetes."),
        ],
    )
    response = answer_question(session, "How do I align with Job #2?")
    assert response["selected_job_id"] == "job-2"
