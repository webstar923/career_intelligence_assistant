from __future__ import annotations

import io
import re
from pathlib import Path

from docx import Document
from pypdf import PdfReader

SUPPORTED_EXTENSIONS = {".txt", ".md", ".pdf", ".docx"}


class DocumentParseError(ValueError):
    """A document cannot be safely parsed by this prototype."""


def parse_upload(filename: str, contents: bytes) -> str:
    """Extract plain text from a small supported file.

    The caller must enforce a file-size limit. We deliberately do not attempt OCR in this
    prototype because scans need a separate, observable asynchronous pipeline in production.
    """
    suffix = Path(filename or "").suffix.lower()
    if suffix not in SUPPORTED_EXTENSIONS:
        raise DocumentParseError("Supported formats are .txt, .md, .pdf, and .docx.")

    try:
        if suffix in {".txt", ".md"}:
            text = contents.decode("utf-8", errors="replace")
        elif suffix == ".pdf":
            reader = PdfReader(io.BytesIO(contents))
            text = "\n".join(page.extract_text() or "" for page in reader.pages)
        else:
            document = Document(io.BytesIO(contents))
            paragraphs = [paragraph.text for paragraph in document.paragraphs]
            table_cells = [cell.text for table in document.tables for row in table.rows for cell in row.cells]
            text = "\n".join(paragraphs + table_cells)
    except Exception as exc:  # pragma: no cover - library-specific failure paths
        raise DocumentParseError(f"Could not read {filename}. Try exporting it as text or PDF.") from exc

    normalized = normalize_text(text)
    if len(normalized) < 20:
        raise DocumentParseError(f"{filename} did not contain enough readable text.")
    return normalized


def normalize_text(text: str) -> str:
    text = text.replace("\x00", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def infer_title(text: str, fallback: str) -> str:
    """Use the first meaningful line as a transparent, predictable job label."""
    for line in text.splitlines():
        clean = re.sub(r"\s+", " ", line).strip(" -•:\t")
        if 3 <= len(clean) <= 90:
            return clean
    return fallback
