import React, { useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { Menu, RefreshCw } from "lucide-react";

import Sidebar from "./components/Sidebar";
import { ToastProvider } from "./contexts/ToastContext";

import Dashboard from "./pages/Dashboard";
import SubmitFeedback from "./pages/SubmitFeedback";
import FeedbackList from "./pages/FeedbackList";
import FeedbackDetails from "./pages/FeedbackDetails";
import EditFeedback from "./pages/EditFeedback";
import SearchFeedback from "./pages/SearchFeedback";

import "./App.css";

const PAGE_INFO = {
  "/":          { title: "Dashboard",      subtitle: "Overview of feedback activity" },
  "/submit":    { title: "Submit Feedback", subtitle: "Share your feedback with us" },
  "/feedback":  { title: "All Feedback",   subtitle: "Browse and manage all feedback records" },
  "/search":    { title: "Search & Filter", subtitle: "Find feedback by keyword, rating or program" },
};

function pageInfoForPath(path) {
  if (PAGE_INFO[path]) return PAGE_INFO[path];
  if (path.startsWith("/feedback/") && path.endsWith("/edit"))
    return { title: "Edit Feedback", subtitle: "Update feedback details" };
  if (path.startsWith("/feedback/"))
    return { title: "Feedback Details", subtitle: "Full feedback information" };
  return { title: "Feedback Management System", subtitle: "" };
}

function Topbar({ onMenuClick }) {
  const { pathname } = useLocation();
  const { title, subtitle } = pageInfoForPath(pathname);
  return (
    <header className="topbar">
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button className="menu-toggle" onClick={onMenuClick} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <div className="topbar-title">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      <div className="topbar-actions">
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => window.location.reload()}
          title="Reload"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>
    </header>
  );
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <ToastProvider>
      <div className="app">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="app-main">
          <Topbar onMenuClick={() => setSidebarOpen(true)} />
          <div className="app-content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/submit" element={<SubmitFeedback />} />
              <Route path="/feedback" element={<FeedbackList />} />
              <Route path="/feedback/:id" element={<FeedbackDetails />} />
              <Route path="/feedback/:id/edit" element={<EditFeedback />} />
              <Route path="/search" element={<SearchFeedback />} />
            </Routes>
          </div>
          <footer className="app-footer">
            Phase 1 Capstone · React + FastAPI + SQLite · © 2026
          </footer>
        </div>
      </div>
    </ToastProvider>
  );
}

export default App;
