import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
  LineChart, Line, PieChart, Pie, Legend,
} from "recharts";
import {
  Download, RefreshCw, ThumbsUp, ThumbsDown, Minus, Trophy, AlertOctagon,
  Sparkles, UploadCloud, MessageSquareText,
} from "lucide-react";

import { etlService } from "../services/etlService";
import { useAuth } from "../contexts/AuthContext";
import { Card, CardHeader, CardBody } from "../components/ui/Card";
import Empty from "../components/ui/Empty";
import Skeleton from "../components/ui/Skeleton";
import Pill from "../components/ui/Pill";

const SENTIMENT_COLORS = { positive: "#10b981", neutral: "#f59e0b", negative: "#ef4444" };

export default function AnalyticsDashboard() {
  const { isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true); setError(null);
    try { setData(await etlService.getAnalytics()); }
    catch { setError("Could not load analytics."); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const programData = useMemo(
    () => (data?.program_ratings || []).map((p) => ({
      name: p.program_name.length > 26 ? p.program_name.slice(0, 23) + "…" : p.program_name,
      avg: p.average_rating,
      count: p.review_count,
    })),
    [data]
  );

  const sentimentData = useMemo(() => {
    if (!data) return [];
    const s = data.sentiment || {};
    return [
      { name: "Positive", value: s.positive || 0, fill: SENTIMENT_COLORS.positive },
      { name: "Neutral",  value: s.neutral  || 0, fill: SENTIMENT_COLORS.neutral },
      { name: "Negative", value: s.negative || 0, fill: SENTIMENT_COLORS.negative },
    ];
  }, [data]);

  if (loading) {
    return (
      <>
        <div className="ph"><div><h2>Analytics</h2><p>Loading…</p></div></div>
        <div className="stat-grid">{[1,2,3,4].map((i) => <Skeleton.CardSkel key={i} />)}</div>
        <div className="grid-2"><Skeleton height={320} radius={16} /><Skeleton height={320} radius={16} /></div>
      </>
    );
  }

  if (error) return <Card><div className="card-pad"><Empty title="Unable to load" message={error} /></div></Card>;

  if (!data || !data.run_id) {
    return (
      <>
        <div className="ph">
          <div><h2>Analytics</h2><p>Insights from your latest ETL run will appear here.</p></div>
        </div>
        <Card>
          <Empty
            title="No ETL runs yet"
            message={isAdmin ? "Upload a feedback dataset to unlock analytics." : "An administrator needs to upload data first."}
            action={isAdmin ? <Link to="/etl/upload" className="btn btn-primary"><UploadCloud size={14} /> Upload dataset</Link> : null}
          />
        </Card>
      </>
    );
  }

  return (
    <>
      <div className="ph">
        <div>
          <h2>Analytics</h2>
          <p>Run #{data.run_id} · KPIs derived from the most recent ETL run.</p>
        </div>
        <div className="ph-actions">
          <button className="btn btn-ghost" onClick={load}><RefreshCw size={14} /> Refresh</button>
          {isAdmin && (
            <>
              <a className="btn btn-primary" href={etlService.downloadReportUrl("xlsx", data.run_id)}>
                <Download size={14} /> Excel report
              </a>
              <a className="btn btn-secondary" href={etlService.downloadReportUrl("csv", data.run_id)}>
                <Download size={14} /> CSV
              </a>
            </>
          )}
        </div>
      </div>

      {/* KPI strip */}
      <div className="stat-grid">
        {[
          { icon: Trophy, label: "Total feedback", value: data.total_feedback, tint: "rgba(124,92,255,0.14)" },
          { icon: Sparkles, label: "Average rating", value: `${data.average_rating} / 5`, tint: "rgba(245,158,11,0.14)" },
          { icon: ThumbsUp, label: "Positive", value: data.sentiment.positive, tint: "rgba(16,185,129,0.14)" },
          { icon: ThumbsDown, label: "Negative", value: data.sentiment.negative, tint: "rgba(239,68,68,0.14)" },
        ].map((t, i) => (
          <div key={i} className="stat" style={{ "--stat-tint": t.tint }}>
            <div className="stat-icon"><t.icon size={18} /></div>
            <div className="stat-label">{t.label}</div>
            <div className="stat-value">{t.value}</div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <Card>
          <CardHeader title="Average rating per program" subtitle="Programs sorted by mean rating" />
          <CardBody>
            {programData.length === 0 ? (
              <Empty title="No programs to show" />
            ) : (
              <div style={{ height: 380 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={programData} layout="vertical" margin={{ left: 20, right: 16 }}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 5]} stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis dataKey="name" type="category" width={150} stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      cursor={{ fill: "var(--bg-muted)" }}
                      contentStyle={{ background: "var(--bg-elevated)", border: "1px solid var(--border-soft)", borderRadius: 10, color: "var(--text-primary)", fontSize: 12 }}
                      formatter={(v, _n, p) => [`${v} ★  (${p.payload.count} reviews)`, "Avg rating"]}
                    />
                    <Bar dataKey="avg" radius={[0, 8, 8, 0]} isAnimationActive={false}>
                      {programData.map((d, i) => (
                        <Cell key={i} fill={d.avg >= 4 ? "#10b981" : d.avg >= 3 ? "#f59e0b" : "#ef4444"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Sentiment mix" subtitle="Comment-based classification" />
          <CardBody>
            {sentimentData.every((d) => d.value === 0) ? (
              <Empty title="No data" />
            ) : (
              <div style={{ height: 380 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={sentimentData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={120} paddingAngle={3} isAnimationActive={false} />
                    <Tooltip contentStyle={{ background: "var(--bg-elevated)", border: "1px solid var(--border-soft)", borderRadius: 10, color: "var(--text-primary)", fontSize: 12 }} />
                    <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: 12, color: "var(--text-secondary)" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <Card>
          <CardHeader title="Monthly trend" subtitle="Volume of feedback over time" />
          <CardBody>
            {(!data.monthly_trend || data.monthly_trend.length === 0) ? (
              <Empty title="No trend data" />
            ) : (
              <div style={{ height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.monthly_trend} margin={{ left: -10, right: 16 }}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: "var(--bg-elevated)", border: "1px solid var(--border-soft)", borderRadius: 10, color: "var(--text-primary)", fontSize: 12 }} />
                    <Line type="monotone" dataKey="count" stroke="#7c5cff" strokeWidth={2.5} dot={{ r: 4, fill: "#7c5cff" }} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Best vs worst" subtitle="Highest and lowest rated programs" />
          <CardBody>
            <div className="stack" style={{ gap: 12 }}>
              <Highlight
                tone="success"
                icon={<Trophy size={18} />}
                label="Highest rated"
                program={data.highest_rated?.program_name || "—"}
                avg={data.highest_rated?.average_rating}
              />
              <Highlight
                tone="danger"
                icon={<AlertOctagon size={18} />}
                label="Lowest rated"
                program={data.lowest_rated?.program_name || "—"}
                avg={data.lowest_rated?.average_rating}
              />
            </div>
          </CardBody>
        </Card>
      </div>

      <Card style={{ marginTop: 16 }}>
        <CardHeader title="All programs" subtitle="Full breakdown by program" />
        <div className="card-flush">
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Program</th>
                  <th style={{ width: 140 }}>Avg rating</th>
                  <th style={{ width: 140 }}>Reviews</th>
                </tr>
              </thead>
              <tbody>
                {(data.program_ratings || []).map((p) => (
                  <tr key={p.program_name}>
                    <td><span className="strong">{p.program_name}</span></td>
                    <td><Pill tone={p.average_rating >= 4 ? "success" : p.average_rating >= 3 ? "warning" : "danger"}>{p.average_rating} ★</Pill></td>
                    <td>{p.review_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
    </>
  );
}

function Highlight({ tone, icon, label, program, avg }) {
  const colors = {
    success: { bg: "rgba(16,185,129,0.10)", border: "rgba(16,185,129,0.25)", fg: "var(--success)" },
    danger:  { bg: "rgba(239,68,68,0.10)",  border: "rgba(239,68,68,0.25)",  fg: "var(--danger)" },
  }[tone] || {};
  return (
    <div style={{ padding: 14, background: colors.bg, border: `1px solid ${colors.border}`, borderRadius: 12 }}>
      <div className="row" style={{ gap: 6, color: colors.fg, fontWeight: 700, fontSize: 12 }}>
        {icon} {label}
      </div>
      <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4, color: "var(--text-primary)" }}>{program}</div>
      <div className="muted text-sm" style={{ marginTop: 2 }}>Avg rating: {avg ?? "—"} {avg ? "★" : ""}</div>
    </div>
  );
}
