import React from "react";
import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Sparkles,
  LayoutDashboard,
  MessageSquareText,
  Search,
  PenSquare,
  UploadCloud,
  LineChart,
  History,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

function NavItem({ to, end, icon: Icon, label }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `sb-link ${isActive ? "active" : ""}`}>
      <Icon size={17} />
      <span className="sb-link-label">{label}</span>
    </NavLink>
  );
}

export default function Sidebar({ open, onClose }) {
  const { user, isAdmin } = useAuth();

  const initials = (user?.full_name || user?.email || "?")
    .split(/[\s@.]+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      <div className={`sb-backdrop ${open ? "open" : ""}`} onClick={onClose} />
      <aside className={`sb ${open ? "open" : ""}`}>
        <div className="sb-brand">
          <motion.div
            className="sb-logo"
            initial={{ rotate: -8, scale: 0.9 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <Sparkles size={18} />
          </motion.div>
          <div className="sb-brand-text">
            <h1>FMS</h1>
            <span>Feedback Platform</span>
          </div>
        </div>

        <nav style={{ flex: 1, overflowY: "auto" }}>
          {isAdmin && (
            <>
              <div className="sb-section">Overview</div>
              <NavItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" />
            </>
          )}

          <div className="sb-section">{isAdmin ? "Reviews" : "Workspace"}</div>
          <NavItem to="/feedback" icon={MessageSquareText} label={isAdmin ? "All Reviews" : "Browse Reviews"} />
          <NavItem to="/search" icon={Search} label="Search" />
          {isAdmin && <NavItem to="/submit" icon={PenSquare} label="New Review" />}

          <div className="sb-section">Analytics</div>
          <NavItem to="/analytics" icon={LineChart} label="Analytics" />

          {isAdmin && (
            <>
              <div className="sb-section">ETL Pipeline</div>
              <NavItem to="/etl/upload" icon={UploadCloud} label="Upload Data" />
              <NavItem to="/etl/analytics" icon={History} label="ETL Analytics" />
            </>
          )}
        </nav>

        <div className="sb-footer">
          {user && (
            <div className="sb-userbox">
              <div className={`sb-avatar ${isAdmin ? "is-admin" : ""}`}>{initials}</div>
              <div className="sb-userbox-meta">
                <div className="sb-userbox-name">{user.full_name || user.email}</div>
                <div className="sb-userbox-role">
                  {isAdmin ? <ShieldCheck size={11} /> : <UserIcon size={11} />}
                  {isAdmin ? "Administrator" : "Member"}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
