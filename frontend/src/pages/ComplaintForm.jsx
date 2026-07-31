import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updateDraftField, resetDraft, saveComplaint, clearFieldHighlights } from "../features/complaints/complaintsSlice";

const SOURCES = ["Email", "Phone Call", "Written Letter", "Customer Portal", "Other"];
const TYPES = ["Quality Defect", "Adverse Event", "Packaging-Labeling", "Documentation", "Other"];
const SITE_BLOCKS = ["API Manufacturing Block", "FDF Manufacturing Block", "Packaging Block", "Warehouse & Distribution", "Not Specified"];
const SEVERITIES = ["Critical", "Major", "Minor"];
const PRIORITIES = ["Urgent", "High", "Medium", "Low"];

const PLACEHOLDER = "Awaiting AI extraction...";
const CLASSIFICATION_PLACEHOLDER = "Awaiting AI classification...";

function TextField({ label, field, draft, onChange, highlighted, placeholder }) {
  return (
    <div className="field">
      <label className="field-label">{label}</label>
      <input
        type="text"
        placeholder={placeholder || PLACEHOLDER}
        value={draft[field] || ""}
        onChange={onChange(field)}
        className={highlighted ? "field-highlighted" : ""}
      />
    </div>
  );
}

function SelectField({ label, field, draft, onChange, options, highlighted, placeholder }) {
  return (
    <div className="field">
      <label className="field-label">{label}</label>
      <select value={draft[field] || ""} onChange={onChange(field)} className={highlighted ? "field-highlighted" : ""}>
        <option value="" disabled>
          {placeholder || PLACEHOLDER}
        </option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function ComplaintForm() {
  const dispatch = useDispatch();
  const draft = useSelector((state) => state.complaints.draft);
  const hasAnalyzed = useSelector((state) => state.complaints.hasAnalyzed);
  const lastUpdatedFields = useSelector((state) => state.complaints.lastUpdatedFields);
  const saveStatus = useSelector((state) => state.complaints.saveStatus);
  const error = useSelector((state) => state.complaints.error);

  useEffect(() => {
    if (lastUpdatedFields.length === 0) return;
    const timer = setTimeout(() => dispatch(clearFieldHighlights()), 2500);
    return () => clearTimeout(timer);
  }, [lastUpdatedFields, dispatch]);

  const isHighlighted = (field) => lastUpdatedFields.includes(field);

  const handleChange = (field) => (e) => {
    const value = field === "capa_recommended" ? e.target.checked : e.target.value;
    dispatch(updateDraftField({ field, value }));
  };

  const handleReset = () => dispatch(resetDraft());
  const handleSave = () => dispatch(saveComplaint(draft));

  const badge = hasAnalyzed
    ? { label: "Ready to Commit", className: "status-badge badge-ready" }
    : { label: "Pending Triage", className: "status-badge badge-pending" };

  return (
    <section className="card form-card">
      <div className="form-header">
        <div>
          <h2>Log Customer Complaint</h2>
          <p className="muted">API &amp; FDF Quality Assurance Module</p>
        </div>
        <span className={badge.className}>
          <span className="badge-dot" />
          {badge.label}
        </span>
      </div>

      <div className="form-section">
        <h3>1. Origin &amp; Customer Details</h3>
        <div className="form-grid">
          <SelectField label="Complaint Source" field="complaint_source" draft={draft} onChange={handleChange} options={SOURCES} highlighted={isHighlighted("complaint_source")} />
          <TextField label="Customer Name" field="customer_name" draft={draft} onChange={handleChange} highlighted={isHighlighted("customer_name")} />
          <TextField label="Customer Contact" field="customer_contact" draft={draft} onChange={handleChange} highlighted={isHighlighted("customer_contact")} />
        </div>
      </div>

      <div className="form-section">
        <h3>2. Product &amp; Batch Identification</h3>
        <div className="form-grid">
          <TextField label="Product Name" field="product_name" draft={draft} onChange={handleChange} highlighted={isHighlighted("product_name")} />
          <TextField label="Product Strength / Grade" field="product_strength" draft={draft} onChange={handleChange} highlighted={isHighlighted("product_strength")} />
          <TextField label="Batch / Lot Number" field="batch_number" draft={draft} onChange={handleChange} highlighted={isHighlighted("batch_number")} />
          <TextField label="Affected Quantity" field="quantity_affected" draft={draft} onChange={handleChange} highlighted={isHighlighted("quantity_affected")} />
          <TextField label="Manufacturing Site" field="manufacturing_site" draft={draft} onChange={handleChange} highlighted={isHighlighted("manufacturing_site")} />
          <TextField label="Manufacturing Date" field="manufacturing_date" draft={draft} onChange={handleChange} highlighted={isHighlighted("manufacturing_date")} />
          <TextField label="Expiry Date" field="expiry_date" draft={draft} onChange={handleChange} highlighted={isHighlighted("expiry_date")} />
        </div>
      </div>

      <div className="form-section">
        <h3>3. Facility &amp; Material Impact</h3>
        <div className="form-grid">
          <SelectField
            label="Originating Site Block"
            field="facility_site_block"
            draft={draft}
            onChange={handleChange}
            options={SITE_BLOCKS}
            placeholder={CLASSIFICATION_PLACEHOLDER}
            highlighted={isHighlighted("facility_site_block")}
          />
          <TextField
            label="Impacted Non-Product Materials (NPM)"
            field="impacted_npm"
            draft={draft}
            onChange={handleChange}
            placeholder="e.g., Primary packaging..."
            highlighted={isHighlighted("impacted_npm")}
          />
        </div>
      </div>

      <div className="form-section">
        <h3>4. Defect Analysis</h3>
        <div className="form-grid">
          <SelectField label="Complaint Category" field="complaint_type" draft={draft} onChange={handleChange} options={TYPES} highlighted={isHighlighted("complaint_type")} />
          <TextField label="Complaint Date" field="complaint_date" draft={draft} onChange={handleChange} highlighted={isHighlighted("complaint_date")} />
        </div>
        <div className={`field ${isHighlighted("description") ? "field-highlighted-block" : ""}`}>
          <label className="field-label">Complaint Description</label>
          <textarea
            rows={4}
            placeholder="AI will synthesize the complaint into a formal QMS description..."
            value={draft.description || ""}
            onChange={handleChange("description")}
          />
        </div>

        {hasAnalyzed && (
          <div className="risk-assessment-box">
            <div className="risk-assessment-title">
              <span>🛡</span> AI Copilot Risk Assessment
            </div>
            <div className="form-grid">
              <SelectField label="Severity (Suggested)" field="risk_level" draft={draft} onChange={handleChange} options={SEVERITIES} highlighted={isHighlighted("risk_level")} />
              <SelectField label="Priority" field="priority" draft={draft} onChange={handleChange} options={PRIORITIES} highlighted={isHighlighted("priority")} />
            </div>
            <TextField
              label="Suggested Next Action"
              field="suggested_next_action"
              draft={draft}
              onChange={handleChange}
              highlighted={isHighlighted("suggested_next_action")}
            />
            <div className="field">
              <label className="field-label">Initial Risk Assessment</label>
              <textarea
                rows={2}
                value={draft.risk_rationale || ""}
                onChange={handleChange("risk_rationale")}
                className={isHighlighted("risk_rationale") ? "field-highlighted" : ""}
              />
            </div>
            <div className="field">
              <label className="field-label">AI Summary</label>
              <textarea rows={2} value={draft.summary || ""} onChange={handleChange("summary")} />
            </div>
            <label className="capa-checkbox">
              <input type="checkbox" checked={!!draft.capa_recommended} onChange={handleChange("capa_recommended")} />
              CAPA (Corrective and Preventive Action) Recommended
            </label>
          </div>
        )}
      </div>

      <div className="form-footer">
        <button className="btn btn-outline" onClick={handleReset}>
          ↺ Reset Form
        </button>
        <button className="btn btn-primary" onClick={handleSave} disabled={saveStatus === "loading"}>
          {saveStatus === "loading" ? "Committing..." : "Commit to QMS Ledger"}
        </button>
      </div>

      {saveStatus === "failed" && <p className="error-text">Save failed: {error}</p>}
    </section>
  );
}
