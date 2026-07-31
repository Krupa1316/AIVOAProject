import { NavLink } from "react-router-dom";

export default function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-brand">
        <span className="navbar-logo">Rx</span>
        <div>
          <div className="navbar-title">Complaint Management System</div>
          <div className="navbar-subtitle">Pharmaceutical Quality Management</div>
        </div>
      </div>
      <nav className="navbar-links">
        <NavLink to="/" end className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
          Log Complaint
        </NavLink>
        <NavLink to="/complaints" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
          All Complaints
        </NavLink>
      </nav>
    </header>
  );
}
