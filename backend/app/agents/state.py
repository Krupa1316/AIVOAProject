from typing import TypedDict


class ComplaintState(TypedDict, total=False):
    raw_text: str

    complaint_source: str
    customer_name: str
    customer_contact: str

    product_name: str
    product_strength: str
    batch_number: str
    manufacturing_site: str
    manufacturing_date: str
    expiry_date: str
    quantity_affected: str

    facility_site_block: str
    impacted_npm: str

    complaint_type: str
    complaint_date: str
    description: str

    summary: str

    risk_level: str
    priority: str
    risk_rationale: str
    suggested_next_action: str
    capa_recommended: bool
