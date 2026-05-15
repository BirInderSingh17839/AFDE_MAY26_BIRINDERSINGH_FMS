import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { feedbackService } from "../services/feedbackService";
import RatingStars from "../components/RatingStars";

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const [s, all] = await Promise.all([
          feedbackService.getStats(),
          feedbackService.getAll(),
        ]);
        setStats(s);
        setRecent(all.slice(0, 5));
      } catch (err) {
        setError("Failed to load dashboard. Is the backend running on :8000?");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="loading">Loading dashboard…</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Dashboard</h2>
        <Link to="/submit" className="btn btn-primary">+ Submit Feedback</Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="label">Total Feedback</div>
          <div className="value">{stats.total_feedback}</div>
        </div>
        <div className="stat-card rating">
          <div className="label">Average Rating</div>
          <div className="value">
            {stats.average_rating} <small style={{ fontSize: 14, color: "#6b7280" }}>/ 5</small>
          </div>
          <div style={{ marginTop: 6 }}>
            <RatingStars value={stats.average_rating} />
          </div>
        </div>
        <div className="stat-card recent">
          <div className="label">Recent Entries</div>
          <div className="value">{recent.length}</div>
        </div>
      </div>

      <div className="card">
        <h2>Rating Distribution</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {[5, 4, 3, 2, 1].map((r) => {
            const count = stats.rating_distribution[r] || 0;
            const pct = stats.total_feedback
              ? Math.round((count / stats.total_feedback) * 100)
              : 0;
            return (
              <div key={r} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 80 }}><RatingStars value={r} /></div>
                <div style={{ flex: 1, background: "#f3f4f6", borderRadius: 4, height: 18, overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      background: "#2563eb",
                      height: "100%",
                      transition: "width 0.3s",
                    }}
                  />
                </div>
                <div style={{ width: 70, fontSize: 13, color: "#6b7280" }}>
                  {count} ({pct}%)
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2>Recent Feedback</h2>
        {recent.length === 0 ? (
          <div className="empty-state">
            No feedback yet. <Link to="/submit" style={{ color: "#2563eb" }}>Submit the first one</Link>.
          </div>
        ) : (
          <ul style={{ listStyle: "none" }}>
            {recent.map((f) => (
              <li
                key={f.feedback_id}
                style={{
                  padding: "12px 0",
                  borderBottom: "1px solid #f3f4f6",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <div>
                  <strong>{f.participant_name}</strong>{" "}
                  <span style={{ color: "#6b7280" }}>on</span>{" "}
                  <em>{f.program_name}</em>
                </div>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <RatingStars value={f.rating} />
                  <Link to={`/feedback/${f.feedback_id}`} className="btn btn-link">View</Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
