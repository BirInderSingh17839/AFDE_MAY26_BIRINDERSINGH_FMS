import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  PenSquare,
  ListChecks,
  Search,
  MessageSquareHeart,
} from "lucide-react";

function Sidebar({ open, onClose }) {
  const handleLinkClick = () => {
    if (window.innerWidth <= 900) onClose?.();
  };

  return (
    <>
      <div className={`sidebar-backdrop ${open ? "open" : ""}`} onClick={onClose} />
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            <MessageSquareHeart size={20} />
          </div>
          <div className="sidebar-brand-text">
            <h1>FMS</h1>
            <span>Feedback System</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-nav-section">Main</div>
          <NavLink to="/" end className="sidebar-link" onClick={handleLinkClick}>
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>
          <NavLink to="/submit" className="sidebar-link" onClick={handleLinkClick}>
            <PenSquare size={18} /> Submit Feedback
          </NavLink>

          <div className="sidebar-nav-section" style={{ marginTop: "var(--space-3)" }}>
            Manage
          </div>
          <NavLink to="/feedback" className="sidebar-link" onClick={handleLinkClick}>
            <ListChecks size={18} /> All Feedback
          </NavLink>
          <NavLink to="/search" className="sidebar-link" onClick={handleLinkClick}>
            <Search size={18} /> Search &amp; Filter
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="version">
            <span className="dot" />
            <span>v2.0 · Phase 1</span>
          </div>
          <div style={{ marginTop: 4, fontSize: 11 }}>React + FastAPI</div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
