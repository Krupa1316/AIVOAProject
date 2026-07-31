from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict


class AnalysisResult(BaseModel):
    complaint_source: str = ""
    customer_name: str = ""
    customer_contact: str = ""

    product_name: str = ""
    product_strength: str = ""
    batch_number: str = ""
    manufacturing_site: str = ""
    manufacturing_date: str = ""
    expiry_date: str = ""
    quantity_affected: str = ""

    facility_site_block: str = ""
    impacted_npm: str = ""

    complaint_type: str = "Other"
    complaint_date: str = ""
    description: str = ""

    summary: str = ""
    risk_level: str = "Minor"
    priority: str = "Medium"
    risk_rationale: str = ""
    suggested_next_action: str = ""
    capa_recommended: bool = False


class ComplaintCreate(AnalysisResult):
    status: str = "Pending Triage"


class ComplaintOut(ComplaintCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class ComplaintUpdate(BaseModel):
    status: Optional[str] = None
    capa_recommended: Optional[bool] = None


class ChatMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    complaint: AnalysisResult
    history: List[ChatMessage] = []
    message: str


class ChatResponse(BaseModel):
    intent: str  # "correction" | "question"
    field_updates: dict = {}
    reply: str
