import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, Link } from "react-router-dom";
import { fetchComplaintDetail, updateComplaintDetail } from "../features/complaints/complaintsSlice";
import RiskBadge from "../components/RiskBadge";

const STATUSES = ["Pending Triage", "Under Review", "Closed"];

function ReadField({ label, value }) {
  return (
    <div className="detail-field">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value || "—"}</span>
    </div>
  );
}

export default function ComplaintDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const complaint = useSelector((state) => state.complaints.detail);
  const detailStatus = useSelector((state) => state.complaints.detailStatus);
  const updateStatus = useSelector((state) => state.complaints.updateStatus);

  const [status, setStatus] = useState("");
  const [capa, setCapa] = useState(false);

  useEffect(() => {
    dispatch(fetchComplaintDetail(id));
  }, [dispatch, id]);

  useEffect(() => {
    if (complaint) {
      setStatus(complaint.status);
      setCapa(complaint.capa_recommended);
    }
  }, [complaint]);

  if (detailStatus === "loading" || !complaint) {
    return (
      <section className="card">
        <p className="muted">Loading complaint...</p>
      </section>
    );
  }

  const handleSave = () => {
    dispatch(updateComplaintDetail({ id, updates: { status, capa_recommended: capa } }));
  };

  return (
    <div className="detail-layout">
      <Link to="/complaints" className="back-link">
        ← Back to all complaints
      </Link>

      <section className="card">
        <div className="form-header">
          <div>
            <h2>Complaint #{complaint.id}</h2>
            <p className="muted">API &amp; FDF Quality Assurance Module &middot; Logged {new Date(complaint.created_at).toLocaleString()}</p>
          </div>
          <RiskBadge level={complaint.risk_level} />
        </div>

        <div className="form-section">
          <h3>Origin &amp; Customer Details</h3>
          <div className="detail-grid">
            <ReadField label="Complaint Source" value={complaint.complaint_source} />
            <ReadField label="Customer Name" value={complaint.customer_name} />
            <ReadField label="Customer Contact" value={complaint.customer_contact} />
          </div>
        </div>

        <div className="form-section">
          <h3>Product &amp; Batch Identification</h3>
          <div className="detail-grid">
            <ReadField label="Product Name" value={complaint.product_name} />
            <ReadField label="Product Strength / Grade" value={complaint.product_strength} />
            <ReadField label="Batch / Lot Number" value={complaint.batch_number} />
            <ReadField label="Affected Quantity" value={complaint.quantity_affected} />
            <ReadField label="Manufacturing Site" value={complaint.manufacturing_site} />
            <ReadField label="Manufacturing Date" value={complaint.manufacturing_date} />
            <ReadField label="Expiry Date" value={complaint.expiry_date} />
          </div>
        </div>

        <div className="form-section">
          <h3>Facility &amp; Material Impact</h3>
          <div className="detail-grid">
            <ReadField label="Originating Site Block" value={complaint.facility_site_block} />
            <ReadField label="Impacted Non-Product Materials" value={complaint.impacted_npm} />
          </div>
        </div>

        <div className="form-section">
          <h3>Defect Analysis</h3>
          <div className="detail-grid">
            <ReadField label="Complaint Category" value={complaint.complaint_type} />
            <ReadField label="Complaint Date" value={complaint.complaint_date} />
          </div>
          <ReadField label="Complaint Description" value={complaint.description} />
        </div>

        <div className="form-section">
          <h3>AI Copilot Risk Assessment</h3>
          <div className="detail-grid">
            <ReadField label="Severity" value={complaint.risk_level} />
            <ReadField label="Priority" value={complaint.priority} />
          </div>
          <ReadField label="Suggested Next Action" value={complaint.suggested_next_action} />
          <ReadField label="Risk Rationale" value={complaint.risk_rationale} />
          <ReadField label="AI Summary" value={complaint.summary} />
        </div>
      </section>

      <section className="card reviewer-card">
        <h3>Reviewer Actions</h3>
        <div className="form-grid">
          <div className="field">
            <label className="field-label">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <label className="capa-checkbox">
            <input type="checkbox" checked={capa} onChange={(e) => setCapa(e.target.checked)} />
            CAPA Recommended
          </label>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={updateStatus === "loading"}>
          {updateStatus === "loading" ? "Saving..." : "Save Changes"}
        </button>
        {updateStatus === "succeeded" && <p className="muted small">Saved.</p>}
      </section>
    </div>
  );
}
