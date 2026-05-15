import React from "react";
import { Routes, Route, NavLink } from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import SubmitFeedback from "./pages/SubmitFeedback";
import FeedbackList from "./pages/FeedbackList";
import FeedbackDetails from "./pages/FeedbackDetails";
import EditFeedback from "./pages/EditFeedback";
import SearchFeedback from "./pages/SearchFeedback";

import "./App.css";

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <h1>Feedback Management System</h1>
          <span className="tagline">Centralized feedback collection & management</span>
        </div>
        <nav className="app-nav">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/submit">Submit Feedback</NavLink>
          <NavLink to="/feedback">All Feedback</NavLink>
          <NavLink to="/search">Search & Filter</NavLink>
        </nav>
      </header>

      <main className="app-main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/submit" element={<SubmitFeedback />} />
          <Route path="/feedback" element={<FeedbackList />} />
          <Route path="/feedback/:id" element={<FeedbackDetails />} />
          <Route path="/feedback/:id/edit" element={<EditFeedback />} />
          <Route path="/search" element={<SearchFeedback />} />
        </Routes>
      </main>

      <footer className="app-footer">
        <small>Phase 1 Capstone &middot; React + FastAPI + SQLite</small>
      </footer>
    </div>
  );
}

export default App;
