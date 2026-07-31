from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Complaint
from app.schemas import (
    AnalysisResult,
    ComplaintCreate,
    ComplaintOut,
    ComplaintUpdate,
    ChatRequest,
    ChatResponse,
)
from app.services.document_parser import extract_text_from_upload
from app.agents.graph import run_complaint_analysis
from app.agents.groq_client import chat_json
from app.agents.prompts import chat_router_system_prompt, chat_router_user_prompt

router = APIRouter(prefix="/api/complaints", tags=["complaints"])

CORRECTABLE_FIELDS = set(AnalysisResult.model_fields.keys())
BOOLEAN_FIELDS = {"capa_recommended"}


@router.post("/analyze", response_model=AnalysisResult)
async def analyze_complaint(
    file: Optional[UploadFile] = File(None),
    text: Optional[str] = Form(None),
):
    if file is not None:
        content = await file.read()
        raw_text = extract_text_from_upload(file.filename, content)
    elif text:
        raw_text = text
    else:
        raise HTTPException(status_code=400, detail="Provide either a file upload or pasted text")

    if not raw_text.strip():
        raise HTTPException(status_code=422, detail="Could not extract any text from the provided input")

    result_state = run_complaint_analysis(raw_text)
    return AnalysisResult(**{key: result_state.get(key) for key in AnalysisResult.model_fields.keys()})


@router.post("/chat", response_model=ChatResponse)
def chat_about_complaint(payload: ChatRequest):
    system_prompt = chat_router_system_prompt(payload.complaint.model_dump())
    history = [{"role": m.role, "content": m.content} for m in payload.history]
    user_prompt = chat_router_user_prompt(history, payload.message)

    result = chat_json(system_prompt, user_prompt)

    intent = result.get("intent") if result.get("intent") in ("correction", "question") else "question"
    raw_updates = result.get("field_updates") or {}
    field_updates = {}
    for key, value in raw_updates.items():
        if key not in CORRECTABLE_FIELDS:
            continue
        if key in BOOLEAN_FIELDS:
            field_updates[key] = str(value).strip().lower() in ("true", "yes", "1")
        else:
            field_updates[key] = str(value)

    return ChatResponse(
        intent=intent,
        field_updates=field_updates,
        reply=str(result.get("reply", "") or ""),
    )


@router.post("", response_model=ComplaintOut)
def create_complaint(payload: ComplaintCreate, db: Session = Depends(get_db)):
    complaint = Complaint(**payload.model_dump())
    db.add(complaint)
    db.commit()
    db.refresh(complaint)
    return complaint


@router.get("", response_model=list[ComplaintOut])
def list_complaints(db: Session = Depends(get_db)):
    return db.query(Complaint).order_by(Complaint.created_at.desc()).all()


@router.get("/{complaint_id}", response_model=ComplaintOut)
def get_complaint(complaint_id: int, db: Session = Depends(get_db)):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return complaint


@router.patch("/{complaint_id}", response_model=ComplaintOut)
def update_complaint(complaint_id: int, payload: ComplaintUpdate, db: Session = Depends(get_db)):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    if payload.status is not None:
        complaint.status = payload.status
    if payload.capa_recommended is not None:
        complaint.capa_recommended = payload.capa_recommended

    db.commit()
    db.refresh(complaint)
    return complaint
