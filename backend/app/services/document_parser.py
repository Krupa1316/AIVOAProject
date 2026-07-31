import email
import io

from pypdf import PdfReader
from docx import Document


def extract_text_from_upload(filename: str, content: bytes) -> str:
    lower = filename.lower()

    if lower.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(content))
        return "\n".join(page.extract_text() or "" for page in reader.pages).strip()

    if lower.endswith(".docx"):
        document = Document(io.BytesIO(content))
        return "\n".join(p.text for p in document.paragraphs).strip()

    if lower.endswith(".eml"):
        message = email.message_from_bytes(content)
        parts = [f"From: {message.get('From', '')}", f"Subject: {message.get('Subject', '')}"]
        if message.is_multipart():
            for part in message.walk():
                if part.get_content_type() == "text/plain":
                    parts.append(part.get_payload(decode=True).decode(errors="ignore"))
        else:
            parts.append(message.get_payload(decode=True).decode(errors="ignore"))
        return "\n".join(parts).strip()

    # .txt or anything else: treat as plain text
    return content.decode(errors="ignore").strip()
