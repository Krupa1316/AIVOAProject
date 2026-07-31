const RISK_CLASSES = {
  Critical: "risk-badge risk-critical",
  Major: "risk-badge risk-major",
  Minor: "risk-badge risk-minor",
};

export default function RiskBadge({ level }) {
  const className = RISK_CLASSES[level] || "risk-badge";
  return <span className={className}>{level || "Unclassified"}</span>;
}
