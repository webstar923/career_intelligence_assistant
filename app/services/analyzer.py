from __future__ import annotations

from dataclasses import dataclass, asdict
import re
from typing import Any
from uuid import uuid4

from .retrieval import Chunk, chunk_text, retrieve
from .skill_taxonomy import SKILLS


@dataclass
class JobDocument:
    id: str
    title: str
    text: str


@dataclass
class Citation:
    source_type: str
    source_label: str
    source_id: str
    chunk_index: int
    excerpt: str


@dataclass
class FitResult:
    job_id: str
    title: str
    score: int
    matched_skills: list[str]
    missing_skills: list[str]
    resume_evidence: list[Citation]
    job_evidence: list[Citation]
    summary: str


@dataclass
class AnalysisSession:
    session_id: str
    resume_text: str
    jobs: list[JobDocument]
    fits: list[FitResult]


def _has_alias(text: str, alias: str) -> bool:
    """Avoid matching `go` in unrelated words while supporting punctuation in React.js etc."""
    escaped = re.escape(alias.lower())
    return bool(re.search(rf"(?<!\w){escaped}(?!\w)", text.lower()))


def extract_skills(text: str) -> set[str]:
    return {
        canonical
        for canonical, aliases in SKILLS.items()
        if any(_has_alias(text, alias) for alias in aliases)
    }


def create_analysis(resume_text: str, jobs: list[JobDocument]) -> AnalysisSession:
    resume_skills = extract_skills(resume_text)
    fits = [_analyse_job(resume_text, resume_skills, job) for job in jobs]
    return AnalysisSession(session_id=str(uuid4()), resume_text=resume_text, jobs=jobs, fits=fits)


def _analyse_job(resume_text: str, resume_skills: set[str], job: JobDocument) -> FitResult:
    job_skills = extract_skills(job.text)
    matched = sorted(resume_skills & job_skills)
    missing = sorted(job_skills - resume_skills)

    # The score deliberately represents skill coverage only, not the chance of getting hired.
    # Unknown requirements are not treated as missing, which keeps the score explainable.
    coverage = len(matched) / len(job_skills) if job_skills else 0.0
    score = round(coverage * 100)

    resume_chunks = [
        Chunk("resume", "Resume", "resume", index + 1, text)
        for index, text in enumerate(chunk_text(resume_text))
    ]
    job_chunks = [
        Chunk("job", job.title, job.id, index + 1, text)
        for index, text in enumerate(chunk_text(job.text))
    ]
    evidence_query = " ".join(matched or sorted(job_skills)[:8])
    resume_evidence = [_citation(chunk) for chunk, _score in retrieve(evidence_query, resume_chunks, limit=2)]
    job_evidence = [_citation(chunk) for chunk, _score in retrieve(evidence_query, job_chunks, limit=2)]

    if job_skills:
        summary = (
            f"{len(matched)} of {len(job_skills)} recognised role skills appear in the resume. "
            f"The score is an explainable coverage signal, not a hiring prediction."
        )
    else:
        summary = "The role did not contain recognised skills from the prototype taxonomy, so a numeric score would be misleading."

    return FitResult(
        job_id=job.id,
        title=job.title,
        score=score,
        matched_skills=matched,
        missing_skills=missing,
        resume_evidence=resume_evidence,
        job_evidence=job_evidence,
        summary=summary,
    )


def _citation(chunk: Chunk) -> Citation:
    excerpt = chunk.text[:320].rstrip()
    if len(chunk.text) > 320:
        excerpt += "…"
    return Citation(
        source_type=chunk.document_kind,
        source_label=chunk.document_label,
        source_id=chunk.document_id,
        chunk_index=chunk.chunk_index,
        excerpt=excerpt,
    )


def answer_question(session: AnalysisSession, question: str, selected_job_id: str | None = None) -> dict[str, Any]:
    """Answer with deterministic, grounded templates.

    This is intentionally a retrieval-assisted answer engine rather than a free-form chatbot. It
    offers a safe baseline for an optional LLM output layer to consume later.
    """
    normalized = question.strip().lower()
    if not normalized:
        raise ValueError("Ask a question about a role, skills, alignment, or interview preparation.")

    target = _resolve_target_job(session, normalized, selected_job_id)
    if target is None:
        return {
            "answer": "Please select a job posting so I can keep the answer grounded in one role.",
            "citations": [],
            "selected_job_id": None,
        }

    fit = next(item for item in session.fits if item.job_id == target.id)
    citations = fit.resume_evidence + fit.job_evidence

    if any(term in normalized for term in ("missing", "gap", "lack", "not have")):
        answer = _missing_skills_answer(fit)
    elif any(term in normalized for term in ("interview", "prepare", "question", "prep")):
        answer = _interview_answer(fit)
    elif any(term in normalized for term in ("align", "fit", "match", "experience")):
        answer = _alignment_answer(fit)
    else:
        answer = _general_answer(fit)

    return {
        "answer": answer,
        "citations": [asdict(citation) for citation in _unique_citations(citations)],
        "selected_job_id": target.id,
    }


def _resolve_target_job(session: AnalysisSession, question: str, selected_job_id: str | None) -> JobDocument | None:
    if selected_job_id:
        return next((job for job in session.jobs if job.id == selected_job_id), None)

    match = re.search(r"job\s*#?\s*(\d+)", question)
    if match:
        index = int(match.group(1)) - 1
        if 0 <= index < len(session.jobs):
            return session.jobs[index]
    return session.jobs[0] if len(session.jobs) == 1 else None


def _missing_skills_answer(fit: FitResult) -> str:
    if not fit.missing_skills:
        return (
            f"For the recognised skill requirements in **{fit.title}**, I did not find an obvious gap. "
            "That only means the terms appear in the resume; it does not prove depth of experience."
        )
    gaps = ", ".join(f"**{skill}**" for skill in fit.missing_skills)
    strengths = ", ".join(fit.matched_skills) or "no recognised matching skills"
    return (
        f"The clearest documented gaps for **{fit.title}** are {gaps}. "
        f"Your strongest matching evidence is {strengths}. For each gap, prepare an honest example of adjacent experience, "
        "a learning plan, or a clarifying question for the interviewer rather than claiming experience you do not have."
    )


def _alignment_answer(fit: FitResult) -> str:
    strengths = ", ".join(fit.matched_skills) or "no recognised matching skills"
    gaps = ", ".join(fit.missing_skills) or "no recognised skill gaps"
    return (
        f"For **{fit.title}**, the resume matches {len(fit.matched_skills)} recognised skills: {strengths}. "
        f"The documented gaps are {gaps}. The {fit.score}/100 score is based only on recognised skill coverage; "
        "it does not assess seniority, impact, domain knowledge, or communication quality."
    )


def _interview_answer(fit: FitResult) -> str:
    matched = fit.matched_skills[:3]
    gaps = fit.missing_skills[:3]
    prompts: list[str] = []
    if matched:
        prompts.append(f"Prepare STAR examples that demonstrate {', '.join(matched)} in a production setting.")
    if gaps:
        prompts.append(f"Be ready to discuss how you would close gaps in {', '.join(gaps)} and what adjacent experience transfers.")
    prompts.append("Ask which responsibilities are most important in the first 90 days, then connect your examples to those outcomes.")
    return f"For **{fit.title}**, focus your preparation on: " + " ".join(prompts)


def _general_answer(fit: FitResult) -> str:
    return (
        f"For **{fit.title}**, the explainable skill-coverage signal is {fit.score}/100. "
        f"Matched skills: {', '.join(fit.matched_skills) or 'none detected'}. "
        f"Potential gaps: {', '.join(fit.missing_skills) or 'none detected'}. "
        "Ask about fit, gaps, alignment, or interview preparation for a more focused answer."
    )


def _unique_citations(citations: list[Citation]) -> list[Citation]:
    seen: set[tuple[str, int]] = set()
    unique: list[Citation] = []
    for citation in citations:
        key = (citation.source_id, citation.chunk_index)
        if key not in seen:
            seen.add(key)
            unique.append(citation)
    return unique
