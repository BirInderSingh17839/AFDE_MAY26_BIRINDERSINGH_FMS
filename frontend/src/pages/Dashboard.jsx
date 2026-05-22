import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, Cell,
} from "recharts";
import {
  MessageSquareText, Star, Users, TrendingUp, ArrowRight, UploadCloud,
  Activity, CheckCircle2, AlertCircle, Clock, Sparkles,
} from "lucide-react";

import { feedbackService } from "../services/feedbackService";
import { etlService } from "../services/etlService";
import { Card, CardHeader, CardBody } from "../components/ui/Card";
import Pill from "../components/ui/Pill";
import Skeleton from "../components/ui/Skeleton";
import Empty from "../components/ui/Empty";
import Stars from "../components/ui/Stars";

const RATING_COLORS = ["#ef4444", "#f59e0b", "#facc15", "#22d3ee", "#10b981"];
const RECENT_FEEDBACK_LIMIT = 50;

function timeAgo(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60)    return "just now";
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString();
}

function statusPill(s) {
  if (s === "success") return <Pill tone="success" dot>Success</Pill>;
  if (s === "failed")  return <Pill tone="danger"  dot>Failed</Pill>;
  if (s === "running") return <Pill tone="info"    dot live>Running</Pill>;
  return <Pill>{s}</Pill>;
}

/** Cheap CSS-only entrance — no framer-motion stagger on the critical path. */
function StatTile({ icon: Icon, label, value, trend, tint }) {
  return (
    <div className="stat" style={{ "--stat-tint": tint }}>
      <div className="stat-icon">
        <Icon size={18} />
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {trend && (
        <span className={`stat-trend ${trend.tone}`}>
          {trend.tone === "up" ? <TrendingUp size={11} /> : <Activity size={11} />}
          {trend.text}
        </span>
      )}
    </div>
  );
}

export default function Dashboard() {
  /**
   * Split the loading into two phases so the page feels instant:
   *   - Phase 1 (blocking): stats + a capped recent-feedback list
   *   - Phase 2 (background): the ETL run history feed
   * The ETL feed isn't required to paint the top of the page, so we don't
   * wait on it to render the KPI strip and charts.
   */
  const [stats, setStats] = useState(null);
  const [all, setAll] = useState([]);
  const [runs, setRuns] = useState([]);
  const [primaryLoading, setPrimaryLoading] = useState(true);
  const [runsLoading, setRunsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;

    // Phase 1: parallel fetch of the two endpoints we need to paint the page.
    Promise.all([
      feedbackService.getStats(),
      feedbackService.getAll(RECENT_FEEDBACK_LIMIT),
    ])
      .then(([s, list]) => {
        if (!mounted) return;
        setStats(s);
        setAll(list);
      })
      .catch(() => mounted && setError("Could not load dashboard data."))
      .finally(() => mounted && setPrimaryLoading(false));

    // Phase 2: ETL feed fetches in the background — failure is non-fatal.
    etlService
      .listRuns(8)
      .then((r) => mounted && setRuns(r || []))
      .catch(() => mounted && setRuns([]))
      .finally(() => mounted && setRunsLoading(false));

    return () => { mounted = false; };
  }, []);

  // Trend dataset — last 14 days.
  const trendData = useMemo(() => {
    if (!all.length) return [];
    const map = new Map();
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      map.set(key, { day: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }), count: 0, sum: 0 });
    }
    for (const f of all) {
      const key = new Date(f.submitted_at).toISOString().slice(0, 10);
      const row = map.get(key);
      if (row) { row.count += 1; row.sum += f.rating; }
    }
    return [...map.values()].map((r) => ({ ...r, avg: r.count ? +(r.sum / r.count).toFixed(2) : 0 }));
  }, [all]);

  const distributionData = useMemo(() => {
    if (!stats) return [];
    return [1, 2, 3, 4, 5].map((r) => ({
      rating: `${r}★`,
      count: stats.rating_distribution[r] || 0,
      fill: RATING_COLORS[r - 1],
    }));
  }, [stats]);

  const recent = useMemo(() => all.slice(0, 5), [all]);
  const programCount = useMemo(() => new Set(all.map((f) => f.program_name)).size, [all]);
  const last24h = useMemo(
    () => all.filter((f) => Date.now() - new Date(f.submitted_at).getTime() < 86_400_000).length,
    [all],
  );

  if (primaryLoading) {
    return (
      <>
        <div className="ph">
          <div>
            <h2>Welcome back</h2>
            <p>Loading your workspace…</p>
          </div>
        </div>
        <div className="stat-grid">
          {[1, 2, 3, 4].map((i) => <Skeleton.CardSkel key={i} />)}
        </div>
        <div className="grid-2">
          <Skeleton height={320} radius={16} />
          <Skeleton height={320} radius={16} />
        </div>
      </>
    );
  }

  if (error) {
    return (
      <Card className="card-pad">
        <Empty icon={AlertCircle} title="Unable to load" message={error} />
      </Card>
    );
  }

  const successfulRuns = runs.filter((r) => r.status === "success").length;

  return (
    <>
      <div className="ph">
        <div>
          <h2>Welcome back 👋</h2>
          <p>Here's what's happening across your workspace today.</p>
        </div>
        <div className="ph-actions">
          <Link to="/etl/upload" className="btn btn-secondary"><UploadCloud size={15} /> Upload data</Link>
          <Link to="/submit" className="btn btn-primary"><Sparkles size={15} /> New review</Link>
        </div>
      </div>

      {/* KPI strip */}
      <div className="stat-grid">
        <StatTile
          icon={MessageSquareText}
          label="Total reviews"
          value={stats.total_feedback}
          tint="rgba(124,92,255,0.14)"
          trend={{ tone: "up", text: `${last24h} in last 24h` }}
        />
        <StatTile
          icon={Star}
          label="Average rating"
          value={`${stats.average_rating} / 5`}
          tint="rgba(245,158,11,0.14)"
          trend={{ tone: stats.average_rating >= 4 ? "up" : "flat", text: stats.average_rating >= 4 ? "Healthy" : "Watch" }}
        />
        <StatTile
          icon={Users}
          label="Programs covered"
          value={programCount}
          tint="rgba(0,212,255,0.14)"
          trend={{ tone: "flat", text: "Distinct programs" }}
        />
        <StatTile
          icon={Activity}
          label="ETL runs"
          value={runsLoading ? "—" : runs.length}
          tint="rgba(16,185,129,0.14)"
          trend={{ tone: "up", text: runsLoading ? "Loading…" : `${successfulRuns} successful` }}
        />
      </div>

      {/* Trend + Distribution */}
      <div className="grid-2">
        <Card>
          <CardHeader title="Feedback trend"
            subtitle="Volume of new reviews and rolling average rating (last 14 days)" />
          <CardBody>
            {trendData.every((d) => d.count === 0) ? (
              <Empty icon={Activity} title="No activity yet" message="As reviews come in this chart will populate." />
            ) : (
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ left: -10, right: 8, top: 10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradVolume" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#7c5cff" stopOpacity={0.6} />
                        <stop offset="95%" stopColor="#7c5cff" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gradAvg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#00d4ff" stopOpacity={0.5} />
                        <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="day" stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--bg-elevated)",
                        border: "1px solid var(--border-soft)",
                        borderRadius: 10,
                        color: "var(--text-primary)",
                        fontSize: 12,
                      }}
                    />
                    <Area type="monotone" dataKey="count" stroke="#7c5cff" strokeWidth={2} fill="url(#gradVolume)" name="Reviews" isAnimationActive={false} />
                    <Area type="monotone" dataKey="avg" stroke="#00d4ff" strokeWidth={2} fill="url(#gradAvg)" name="Avg rating" isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Rating mix" subtitle="Distribution across 1★ – 5★" />
          <CardBody>
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distributionData} margin={{ left: -10, right: 8 }}>
                  <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                  <XAxis dataKey="rating" stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: "var(--bg-muted)" }}
                    contentStyle={{
                      background: "var(--bg-elevated)",
                      border: "1px solid var(--border-soft)",
                      borderRadius: 10,
                      color: "var(--text-primary)",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 4, 4]} isAnimationActive={false}>
                    {distributionData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* ETL activity + Recent reviews */}
      <div className="grid-2" style={{ marginTop: 16 }}>
        <Card>
          <CardHeader
            title="ETL activity feed"
            subtitle="Recent pipeline executions"
            right={
              <Link to="/etl/analytics" className="btn btn-ghost btn-sm">
                View all <ArrowRight size={13} />
              </Link>
            }
          />
          {runsLoading ? (
            <div className="card-flush">
              {[1, 2, 3].map((i) => (
                <div key={i} style={{ padding: "12px 20px", borderTop: i === 1 ? 0 : "1px solid var(--border-subtle)" }}>
                  <Skeleton height={42} radius={10} />
                </div>
              ))}
            </div>
          ) : runs.length === 0 ? (
            <CardBody><Empty icon={Activity} title="No ETL runs yet" message="Upload a CSV/XLSX to start tracking runs." /></CardBody>
          ) : (
            <div className="card-flush">
              {runs.slice(0, 5).map((r, idx) => {
                const dur = r.finished_at && r.started_at
                  ? Math.max(0, (new Date(r.finished_at) - new Date(r.started_at)) / 1000).toFixed(1) + "s"
                  : "—";
                return (
                  <div
                    key={r.run_id}
                    style={{
                      display: "grid", gridTemplateColumns: "40px 1fr auto", gap: 12,
                      padding: "12px 20px",
                      borderTop: idx === 0 ? "0" : "1px solid var(--border-subtle)",
                      alignItems: "center",
                    }}
                  >
                    <div style={{
                      width: 36, height: 36, borderRadius: 10,
                      display: "grid", placeItems: "center",
                      background: "var(--bg-muted)", color: "var(--text-secondary)",
                    }}>
                      {r.status === "success" ? <CheckCircle2 size={16} color="#10b981" /> :
                       r.status === "failed"  ? <AlertCircle  size={16} color="#ef4444" /> :
                                                <Clock        size={16} color="#06b6d4" />}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="strong" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13 }}>
                        {r.source_filename || `Run #${r.run_id}`}
                      </div>
                      <div className="muted text-tiny" style={{ marginTop: 2 }}>
                        {r.rows_cleaned} cleaned · {r.rows_rejected} rejected · {dur}
                      </div>
                    </div>
                    <div className="row" style={{ gap: 8 }}>
                      {statusPill(r.status)}
                      <span className="muted text-tiny">{timeAgo(r.started_at)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Recent reviews"
            subtitle="Latest submissions across all programs"
            right={
              <Link to="/feedback" className="btn btn-ghost btn-sm">
                View all <ArrowRight size={13} />
              </Link>
            }
          />
          {recent.length === 0 ? (
            <CardBody><Empty icon={MessageSquareText} title="No reviews yet" /></CardBody>
          ) : (
            <div className="card-flush">
              {recent.map((f, idx) => (
                <div
                  key={f.feedback_id}
                  style={{
                    display: "grid", gridTemplateColumns: "36px 1fr auto", gap: 12,
                    padding: "12px 20px",
                    borderTop: idx === 0 ? 0 : "1px solid var(--border-subtle)",
                    alignItems: "center",
                  }}
                >
                  <div
                    className="sb-avatar"
                    style={{ width: 32, height: 32, fontSize: 11, background: "linear-gradient(135deg, var(--accent-a), var(--accent-b))" }}
                  >
                    {(f.participant_name || "?").split(/\s+/).map((w) => w[0]).slice(0,2).join("").toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="strong" style={{ fontSize: 13 }}>{f.participant_name}</div>
                    <div className="muted text-tiny" style={{ marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {f.program_name}
                    </div>
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <Stars value={f.rating} size={13} />
                    <span className="muted text-tiny">{timeAgo(f.submitted_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
