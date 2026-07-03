from __future__ import annotations

import os
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.services.analyzer import AnalysisSession, JobDocument, answer_question, create_analysis
from app.services.document_parser import DocumentParseError, infer_title, parse_upload

ROOT = Path(__file__).resolve().parent
STATIC_DIR = ROOT / "static"
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_BYTES", "2097152"))
SESSIONS: dict[str, AnalysisSession] = {}

app = FastAPI(
    title="Career Intelligence Assistant",
    version="1.0.0",
    description="A grounded resume-to-job analysis prototype.",
)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


class QuestionPayload(BaseModel):
    session_id: str
    question: str = Field(min_length=2, max_length=1500)
    selected_job_id: str | None = None


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "mode": os.getenv("AI_MODE", "deterministic")}


@app.get("/")
def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.post("/api/analyze")
async def analyze(
    resume: Annotated[UploadFile, File(description="One resume file")],
    jobs: Annotated[list[UploadFile], File(description="One or more job posting files")],
) -> dict:
    if not jobs:
        raise HTTPException(status_code=422, detail="Upload at least one job posting.")
    if len(jobs) > 8:
        raise HTTPException(status_code=422, detail="This prototype supports up to eight job postings at once.")

    resume_text = await _read_upload(resume, role="resume")
    job_documents: list[JobDocument] = []
    for index, upload in enumerate(jobs, start=1):
        job_text = await _read_upload(upload, role=f"job posting {index}")
        job_documents.append(
            JobDocument(id=f"job-{index}", title=infer_title(job_text, f"Job #{index}"), text=job_text)
        )

    session = create_analysis(resume_text, job_documents)
    SESSIONS[session.session_id] = session
    return {
        "session_id": session.session_id,
        "jobs": [{"id": job.id, "title": job.title} for job in session.jobs],
        "fits": [
            {
                "job_id": fit.job_id,
                "title": fit.title,
                "score": fit.score,
                "matched_skills": fit.matched_skills,
                "missing_skills": fit.missing_skills,
                "resume_evidence": [citation.__dict__ for citation in fit.resume_evidence],
                "job_evidence": [citation.__dict__ for citation in fit.job_evidence],
                "summary": fit.summary,
            }
            for fit in session.fits
        ],
    }


@app.post("/api/question")
def ask_question(payload: QuestionPayload) -> dict:
    session = SESSIONS.get(payload.session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Analysis session expired. Upload the documents again.")
    try:
        return answer_question(session, payload.question, payload.selected_job_id)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


async def _read_upload(upload: UploadFile, *, role: str) -> str:
    contents = await upload.read()
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"The {role} is larger than the {MAX_UPLOAD_BYTES // 1024 // 1024} MB prototype limit.",
        )
    try:
        return parse_upload(upload.filename or role, contents)
    except DocumentParseError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
