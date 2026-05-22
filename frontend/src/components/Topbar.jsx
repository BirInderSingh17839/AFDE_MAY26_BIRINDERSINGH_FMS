import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Menu, Sun, Moon, LogOut, User as UserIcon, ShieldCheck, Settings, ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";

const PAGE_INFO = {
  "/dashboard":     { title: "Dashboard",         subtitle: "Live overview of feedback activity" },
  "/feedback":      { title: "Reviews",           subtitle: "Browse all submitted feedback" },
  "/search":        { title: "Search",            subtitle: "Find feedback by keyword, rating or program" },
  "/submit":        { title: "New Review",        subtitle: "Submit a new feedback record" },
  "/analytics":     { title: "Analytics",         subtitle: "Insights from the latest ETL run" },
  "/etl/upload":    { title: "ETL Upload",        subtitle: "Process CSV / Excel datasets" },
  "/etl/analytics": { title: "ETL Analytics",     subtitle: "Run history, performance and logs" },
  "/403":           { title: "Access Denied",     subtitle: "You don't have permission to view this page" },
  "/404":           { title: "Page Not Found",    subtitle: "This route does not exist" },
};

function infoForPath(path) {
  if (PAGE_INFO[path]) return PAGE_INFO[path];
  if (path.startsWith("/feedback/") && path.endsWith("/edit"))
    return { title: "Edit Review", subtitle: "Update an existing review" };
  if (path.startsWith("/feedback/"))
    return { title: "Review Details", subtitle: "Full review record" };
  return { title: "Feedback Management", subtitle: "" };
}

export default function Topbar({ onOpenSidebar }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggle: toggleTheme } = useTheme();
  const { title, subtitle } = infoForPath(pathname);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  const initials = (user?.full_name || user?.email || "?")
    .split(/[\s@.]+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="tb">
      <div className="row" style={{ gap: 10 }}>
        <button className="menu-btn" onClick={onOpenSidebar} aria-label="Open menu">
          <Menu size={18} />
        </button>
        <div className="tb-title">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>

      <div className="tb-actions">
        <button
          className="icon-btn"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          data-tooltip={theme === "dark" ? "Light mode" : "Dark mode"}
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <div className="user-menu" ref={menuRef}>
          <button
            className="user-menu-trigger"
            onClick={() => setMenuOpen((s) => !s)}
            aria-expanded={menuOpen}
            aria-haspopup="true"
          >
            <span className={`sb-avatar ${isAdmin ? "is-admin" : ""}`}>{initials}</span>
            <span className="user-menu-trigger-name">{user?.full_name || user?.email?.split("@")[0]}</span>
            <ChevronDown size={14} />
          </button>
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                className="user-menu-panel"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="user-menu-info">
                  <div className="user-menu-info-name">{user?.full_name || "—"}</div>
                  <div className="user-menu-info-email">{user?.email}</div>
                  <div style={{ marginTop: 6 }}>
                    <span className={`pill ${isAdmin ? "warning" : "info"}`}>
                      {isAdmin ? <ShieldCheck size={11} /> : <UserIcon size={11} />}
                      {isAdmin ? "Administrator" : "Member"}
                    </span>
                  </div>
                </div>
                <div className="user-menu-divider" />
                <button className="user-menu-row" onClick={() => { setMenuOpen(false); navigate("/analytics"); }}>
                  <Settings size={15} /> Workspace settings
                </button>
                <div className="user-menu-divider" />
                <button className="user-menu-row danger" onClick={() => { setMenuOpen(false); logout(); }}>
                  <LogOut size={15} /> Sign out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
