from datetime import datetime

from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime

from app.database import Base


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)

    # Origin & customer details
    complaint_source = Column(String(100), default="")
    customer_name = Column(String(255), default="")
    customer_contact = Column(String(255), default="")

    # Product & batch identification
    product_name = Column(String(255), default="")
    product_strength = Column(String(100), default="")
    batch_number = Column(String(100), default="")
    manufacturing_site = Column(String(255), default="")
    manufacturing_date = Column(String(50), default="")
    expiry_date = Column(String(50), default="")
    quantity_affected = Column(String(100), default="")

    # Facility & material impact
    facility_site_block = Column(String(100), default="")
    impacted_npm = Column(String(255), default="")

    # Defect analysis
    complaint_type = Column(String(100), default="Other")
    complaint_date = Column(String(50), default="")
    description = Column(Text, default="")

    # AI Copilot risk assessment
    summary = Column(Text, default="")
    risk_level = Column(String(20), default="Minor")
    priority = Column(String(20), default="Medium")
    risk_rationale = Column(Text, default="")
    suggested_next_action = Column(Text, default="")
    capa_recommended = Column(Boolean, default=False)

    status = Column(String(30), default="Pending Triage")
    created_at = Column(DateTime, default=datetime.utcnow)
