import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend,
} from "recharts";
import {
  MessageSquare,
  Star,
  TrendingUp,
  Users,
  PenSquare,
  ArrowRight,
} from "lucide-react";

import { feedbackService } from "../services/feedbackService";
import StatCard from "../components/StatCard";
import RatingStars from "../components/RatingStars";
import Skeleton from "../components/Skeleton";
import EmptyState from "../components/EmptyState";

const RATING_COLORS = {
  1: "#ef4444",
  2: "#f97316",
  3: "#f59e0b",
  4: "#22c55e",
  5: "#10b981",
};
const RATING_LABELS = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Very Good", 5: "Excellent" };

function initials(name) {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function timeAgo(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString();
}

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const [s, list] = await Promise.all([
          feedbackService.getStats(),
          feedbackService.getAll(),
        ]);
        setStats(s);
        setAll(list);
      } catch (err) {
        setError("Failed to load dashboard. Is the backend running on :8000?");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const distributionData = useMemo(() => {
    if (!stats) return [];
    return [5, 4, 3, 2, 1].map((r) => ({
      rating: `${r} ★`,
      label: RATING_LABELS[r],
      count: stats.rating_distribution[r] || 0,
      fill: RATING_COLORS[r],
    }));
  }, [stats]);

  const topPrograms = useMemo(() => {
    const map = new Map();
    for (const f of all) {
      const k = f.program_name;
      const entry = map.get(k) || { program: k, count: 0, totalRating: 0 };
      entry.count += 1;
      entry.totalRating += f.rating;
      map.set(k, entry);
    }
    return Array.from(map.values())
      .map((e) => ({
        program: e.program,
        count: e.count,
        avg: +(e.totalRating / e.count).toFixed(2),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [all]);

  const recent = all.slice(0, 6);

  // ----- Loading -----
  if (loading) {
    return (
      <>
        <div className="page-header">
          <div className="page-header-text">
            <h2>Dashboard</h2>
            <p>Loading your feedback overview…</p>
          </div>
        </div>
        <div className="stats-grid">
          {[1, 2, 3, 4].map((i) => <Skeleton.Card key={i} />)}
        </div>
        <div className="card">
          <div className="card-body">
            <Skeleton height={20} width="30%" style={{ marginBottom: 16 }} />
            <Skeleton height={240} />
          </div>
        </div>
      </>
    );
  }

  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <>
      <div className="page-header">
        <div className="page-header-text">
          <h2>Welcome back 👋</h2>
          <p>Here is what is happening with your feedback today.</p>
        </div>
        <div className="page-header-actions">
          <Link to="/submit" className="btn btn-primary">
            <PenSquare size={16} /> New Feedback
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <div className="stats-grid">
        <StatCard
          icon={MessageSquare}
          iconColor="primary"
          label="Total Feedback"
          value={stats.total_feedback}
          meta="All records collected"
        />
        <StatCard
          icon={Star}
          iconColor="warning"
          label="Average Rating"
          value={`${stats.average_rating} / 5`}
          meta={<RatingStars value={stats.average_rating} />}
        />
        <StatCard
          icon={Users}
          iconColor="info"
          label="Programs Covered"
          value={topPrograms.length}
          meta="Distinct trainings / events"
        />
        <StatCard
          icon={TrendingUp}
          iconColor="success"
          label="Recent (24h)"
          value={
            all.filter(
              (f) => Date.now() - new Date(f.submitted_at).getTime() < 86400000
            ).length
          }
          meta="New submissions today"
        />
      </div>

      {/* Charts */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Rating Distribution</h3>
              <div className="card-header-subtitle">How participants are rating overall</div>
            </div>
          </div>
          <div className="card-body" style={{ height: 320 }}>
            {stats.total_feedback === 0 ? (
              <EmptyState title="No data yet" message="Submit feedback to see the chart." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distributionData} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} fontSize={12} stroke="#94a3b8" />
                  <YAxis dataKey="rating" type="category" fontSize={13} stroke="#475569" />
                  <Tooltip
                    cursor={{ fill: "#f1f5f9" }}
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      fontSize: 13,
                    }}
                    formatter={(value, _name, props) => [
                      `${value} feedback${value === 1 ? "" : "s"}`,
                      props.payload.label,
                    ]}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                    {distributionData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Sentiment Mix</h3>
              <div className="card-header-subtitle">Positive vs neutral vs negative</div>
            </div>
          </div>
          <div className="card-body" style={{ height: 320 }}>
            {stats.total_feedback === 0 ? (
              <EmptyState title="No data" message="Awaiting first submission." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      {
                        name: "Positive (4-5)",
                        value:
                          (stats.rating_distribution[5] || 0) +
                          (stats.rating_distribution[4] || 0),
                        fill: "#10b981",
                      },
                      {
                        name: "Neutral (3)",
                        value: stats.rating_distribution[3] || 0,
                        fill: "#f59e0b",
                      },
                      {
                        name: "Negative (1-2)",
                        value:
                          (stats.rating_distribution[1] || 0) +
                          (stats.rating_distribution[2] || 0),
                        fill: "#ef4444",
                      },
                    ]}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={95}
                    paddingAngle={2}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      fontSize: 13,
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    wrapperStyle={{ fontSize: 13 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Top programs + Recent activity */}
      <div className="grid-2" style={{ marginTop: "var(--space-4)" }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Top Programs</h3>
              <div className="card-header-subtitle">Most-reviewed trainings & events</div>
            </div>
            <Link to="/feedback" className="btn btn-ghost btn-sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-flush">
            {topPrograms.length === 0 ? (
              <EmptyState title="No programs yet" />
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Program</th>
                      <th style={{ width: 120 }}>Feedback</th>
                      <th style={{ width: 150 }}>Avg Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topPrograms.map((p) => (
                      <tr key={p.program}>
                        <td><span className="cell-strong">{p.program}</span></td>
                        <td>{p.count}</td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <RatingStars value={p.avg} />
                            <span className="cell-muted">{p.avg}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3>Recent Activity</h3>
              <div className="card-header-subtitle">Latest submissions</div>
            </div>
            <Link to="/feedback" className="btn btn-ghost btn-sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-flush">
            {recent.length === 0 ? (
              <EmptyState
                title="No activity yet"
                message="Submit the first feedback to get started."
                action={
                  <Link to="/submit" className="btn btn-primary btn-sm">
                    <PenSquare size={14} /> Submit Feedback
                  </Link>
                }
              />
            ) : (
              <ul className="feed">
                {recent.map((f) => (
                  <li key={f.feedback_id} className="feed-item">
                    <div className="feed-avatar">{initials(f.participant_name)}</div>
                    <div className="feed-content">
                      <div>
                        <span className="name">{f.participant_name}</span>{" "}
                        <span className="text-muted">on</span>{" "}
                        <span className="program">{f.program_name}</span>
                      </div>
                      {f.comments && <div className="comment">{f.comments}</div>}
                    </div>
                    <div className="feed-meta">
                      <RatingStars value={f.rating} />
                      <span className="feed-time">{timeAgo(f.submitted_at)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default Dashboard;
