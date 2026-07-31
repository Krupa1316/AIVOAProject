import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { loadComplaints } from "../features/complaints/complaintsSlice";
import RiskBadge from "../components/RiskBadge";

export default function ComplaintList() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const list = useSelector((state) => state.complaints.list);
  const listStatus = useSelector((state) => state.complaints.listStatus);

  useEffect(() => {
    dispatch(loadComplaints());
  }, [dispatch]);

  return (
    <section className="card">
      <h2>Logged Complaints</h2>
      <p className="muted">Click a row to review the full record and update its status.</p>

      {listStatus === "loading" && <p className="muted">Loading complaints...</p>}
      {listStatus === "succeeded" && list.length === 0 && (
        <p className="muted">No complaints logged yet. Log one from the "Log Complaint" tab.</p>
      )}

      {list.length > 0 && (
        <table className="complaint-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Customer</th>
              <th>Product</th>
              <th>Batch</th>
              <th>Type</th>
              <th>Severity</th>
              <th>Priority</th>
              <th>CAPA</th>
              <th>Status</th>
              <th>Logged At</th>
            </tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id} className="clickable-row" onClick={() => navigate(`/complaints/${c.id}`)}>
                <td>{c.id}</td>
                <td>{c.customer_name}</td>
                <td>{c.product_name}</td>
                <td>{c.batch_number}</td>
                <td>{c.complaint_type}</td>
                <td>
                  <RiskBadge level={c.risk_level} />
                </td>
                <td>{c.priority}</td>
                <td>{c.capa_recommended ? "Yes" : "No"}</td>
                <td>{c.status}</td>
                <td>{new Date(c.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
