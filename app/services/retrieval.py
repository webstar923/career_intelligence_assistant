from __future__ import annotations

from dataclasses import dataclass
import re
from typing import Iterable

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


@dataclass(frozen=True)
class Chunk:
    document_kind: str
    document_label: str
    document_id: str
    chunk_index: int
    text: str


def chunk_text(text: str, *, chunk_size: int = 700, overlap: int = 120) -> list[str]:
    """Make compact, overlapping chunks that preserve the source text for citations."""
    normalized = re.sub(r"\s+", " ", text).strip()
    if not normalized:
        return []

    sentences = re.split(r"(?<=[.!?])\s+", normalized)
    chunks: list[str] = []
    current = ""
    for sentence in sentences:
        if len(current) + len(sentence) + 1 <= chunk_size:
            current = f"{current} {sentence}".strip()
            continue
        if current:
            chunks.append(current)
        tail = current[-overlap:] if current else ""
        current = f"{tail} {sentence}".strip()
    if current:
        chunks.append(current)
    return chunks


def retrieve(query: str, chunks: Iterable[Chunk], *, limit: int = 4) -> list[tuple[Chunk, float]]:
    items = list(chunks)
    if not query.strip() or not items:
        return []

    corpus = [item.text for item in items]
    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    matrix = vectorizer.fit_transform(corpus + [query])
    similarities = cosine_similarity(matrix[-1], matrix[:-1]).flatten()
    ranked = sorted(enumerate(similarities), key=lambda row: row[1], reverse=True)
    return [(items[index], round(float(score), 4)) for index, score in ranked[:limit] if score > 0]
