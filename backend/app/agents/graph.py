from langgraph.graph import StateGraph, START, END

from app.agents.state import ComplaintState
from app.agents.groq_client import chat_json
from app.agents import prompts

EXTRACTED_FIELD_KEYS = [
    "complaint_source",
    "customer_name",
    "customer_contact",
    "product_name",
    "product_strength",
    "batch_number",
    "manufacturing_site",
    "manufacturing_date",
    "expiry_date",
    "quantity_affected",
    "facility_site_block",
    "impacted_npm",
    "complaint_type",
    "complaint_date",
    "description",
]

ALLOWED_SOURCES = {"Email", "Phone Call", "Written Letter", "Customer Portal", "Other"}
ALLOWED_TYPES = {"Quality Defect", "Adverse Event", "Packaging-Labeling", "Documentation", "Other"}
ALLOWED_SITE_BLOCKS = {
    "API Manufacturing Block",
    "FDF Manufacturing Block",
    "Packaging Block",
    "Warehouse & Distribution",
    "Not Specified",
}
ALLOWED_RISK_LEVELS = {"Critical", "Major", "Minor"}
ALLOWED_PRIORITIES = {"Urgent", "High", "Medium", "Low"}


def extract_fields(state: ComplaintState) -> dict:
    result = chat_json(prompts.EXTRACTION_SYSTEM_PROMPT, prompts.extraction_user_prompt(state["raw_text"]))
    fields = {key: str(result.get(key, "") or "") for key in EXTRACTED_FIELD_KEYS}
    if fields["complaint_source"] not in ALLOWED_SOURCES:
        fields["complaint_source"] = "Other"
    if fields["complaint_type"] not in ALLOWED_TYPES:
        fields["complaint_type"] = "Other"
    if fields["facility_site_block"] not in ALLOWED_SITE_BLOCKS:
        fields["facility_site_block"] = "Not Specified"
    return fields


def summarize(state: ComplaintState) -> dict:
    extracted = {key: state.get(key, "") for key in EXTRACTED_FIELD_KEYS}
    result = chat_json(prompts.SUMMARY_SYSTEM_PROMPT, prompts.summary_user_prompt(state["raw_text"], extracted))
    return {"summary": str(result.get("summary", "") or "")}


def classify_risk(state: ComplaintState) -> dict:
    extracted = {key: state.get(key, "") for key in EXTRACTED_FIELD_KEYS}
    result = chat_json(
        prompts.RISK_SYSTEM_PROMPT,
        prompts.risk_user_prompt(state["raw_text"], extracted, state.get("summary", "")),
    )
    risk_level = result.get("risk_level", "Minor")
    if risk_level not in ALLOWED_RISK_LEVELS:
        risk_level = "Minor"
    priority = result.get("priority", "Medium")
    if priority not in ALLOWED_PRIORITIES:
        priority = "Medium"
    return {
        "risk_level": risk_level,
        "priority": priority,
        "risk_rationale": str(result.get("risk_rationale", "") or ""),
        "suggested_next_action": str(result.get("suggested_next_action", "") or ""),
        "capa_recommended": bool(result.get("capa_recommended", False)),
    }


def _build_graph():
    builder = StateGraph(ComplaintState)
    builder.add_node("extract_fields", extract_fields)
    builder.add_node("summarize", summarize)
    builder.add_node("classify_risk", classify_risk)

    builder.add_edge(START, "extract_fields")
    builder.add_edge("extract_fields", "summarize")
    builder.add_edge("summarize", "classify_risk")
    builder.add_edge("classify_risk", END)

    return builder.compile()


_compiled_graph = _build_graph()


def run_complaint_analysis(raw_text: str) -> ComplaintState:
    return _compiled_graph.invoke({"raw_text": raw_text})
