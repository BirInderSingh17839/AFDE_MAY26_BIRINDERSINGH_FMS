/**
 * ETL Analytics — dedicated admin page for the ETL pipeline.
 *
 * Sections (top → bottom):
 *   1. Overview KPI strip (lifetime runs, success rate, totals, avg duration)
 *   2. Run-frequency area chart  +  Success-vs-failure bar chart
 *   3. Throughput-per-run line chart
 *   4. Run-history table (filterable by status / range / file name) with
 *      per-run download buttons and a slide-in drawer for details.
 *   5. Failed Records section — aggregated across runs, with search,
 *      reason-based filter, pagination, and a client-side CSV export.
 *
 * Performance:
 *   - All read endpoints are cached for 30s (see services/cache.js).
 *   - Recharts animations are turned off — they were the slowest paint step.
 *   - The drawer fetches rejected rows lazily (and only for the opened run).
 *   - Pagination caps the failed-records table at 25 rows per page.
 */

import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import {
  RefreshCw, Filter, Download, FileText,
  Activity, Gauge, Database, Timer, AlertTriangle, ChevronRight, X, UploadCloud,
  Search as SearchIcon, ChevronLeft, ChevronsRight,
} from "lucide-react";

import { etlService } from "../services/etlService";
import { useToast } from "../contexts/ToastContext";
import { Card, CardBody, CardHeader } from "../components/ui/Card";
import Empty from "../components/ui/Empty";
import Skeleton from "../components/ui/Skeleton";
import Pill from "../components/ui/Pill";

const STATUS_FILTERS = [
  { key: "all",     label: "All" },
  { key: "success", label: "Success" },
  { key: "failed",  label: "Failed" },
  { key: "running", label: "Running" },
];

const RANGES = [
  { key: "7d",  label: "Last 7 days",  days: 7 },
  { key: "30d", label: "Last 30 days", days: 30 },
  { key: "90d", label: "Last 90 days", days: 90 },
  { key: "all", label: "All time",     days: 9999 },
];

const FAILED_PAGE_SIZE = 25;

// ----- helpers --------------------------------------------------------------

function durationSec(r) {
  if (!r.started_at || !r.finished_at) return null;
  return Math.max(0, (new Date(r.finished_at) - new Date(r.started_at)) / 1000);
}
function fmtDuration(s) {
  if (s == null) return "—";
  if (s < 1)  return `${Math.round(s * 1000)} ms`;
  if (s < 60) return `${s.toFixed(1)}s`;
  return `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
}
function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
function statusPill(s) {
  if (s === "success") return <Pill tone="success" dot>Success</Pill>;
  if (s === "failed")  return <Pill tone="danger"  dot>Failed</Pill>;
  if (s === "running") return <Pill tone="info"    dot live>Running</Pill>;
  return <Pill>{s}</Pill>;
}

/** Bucket a rejection_reason string into a coarse category for filtering. */
function reasonCategory(reason = "") {
  const r = reason.toLowerCase();
  if (r.includes("rating"))   return "Invalid rating";
  if (r.includes("date"))     return "Invalid date";
  if (r.includes("name"))     return "Missing name";
  if (r.includes("program"))  return "Missing program";
  if (r.includes("missing"))  return "Missing field";
  if (r.includes("duplicate"))return "Duplicate";
  return "Other";
}

// ----------------------------------------------------------------------------

export default function ETLAnalytics() {
  const toast = useToast();
  const [runs, setRuns] = useState([]);
  const [rejected, setRejected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectedLoading, setRejectedLoading] = useState(true);
  const [error, setError] = useState(null);

  // Run-history filters
  const [statusFilter, setStatusFilter] = useState("all");
  const [rangeKey, setRangeKey] = useState("30d");
  const [search, setSearch] = useState("");

  // Failed-records filters
  const [failedSearch, setFailedSearch] = useState("");
  const [reasonFilter, setReasonFilter] = useState("all");
  const [runFilter, setRunFilter] = useState("all");
  const [failedPage, setFailedPage] = useState(1);

  // Drawer state
  const [openRun, setOpenRun] = useState(null);
  const [drawerRejected, setDrawerRejected] = useState([]);
  const [drawerLoading, setDrawerLoading] = useState(false);

  // -- Loaders --------------------------------------------------------------
  const load = async () => {
    setLoading(true); setError(null);
    setRejectedLoading(true);

    // Two parallel calls — neither blocks the page header from rendering.
    const runsP = etlService.listRuns(200).then(setRuns).catch(() => setError("Could not load ETL runs."));
    const rejP  = etlService.getAllRejected(1000).then(setRejected).catch(() => setRejected([]));

    await Promise.allSettled([runsP, rejP]);
    setLoading(false);
    setRejectedLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const refresh = () => {
    etlService.invalidate();
    load();
  };

  // -- Filtering ------------------------------------------------------------
  const filteredRuns = useMemo(() => {
    const range = RANGES.find((r) => r.key === rangeKey);
    const cutoff = Date.now() - (range?.days ?? 9999) * 86_400_000;
    const q = search.trim().toLowerCase();
    return runs.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (rangeKey !== "all") {
        const t = r.started_at ? new Date(r.started_at).getTime() : 0;
        if (t < cutoff) return false;
      }
      if (q && !(r.source_filename || "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [runs, statusFilter, rangeKey, search]);

  const reasonCategories = useMemo(() => {
    const set = new Set();
    for (const r of rejected) set.add(reasonCategory(r.rejection_reason));
    return ["all", ...Array.from(set).sort()];
  }, [rejected]);

  const runOptions = useMemo(
    () => ["all", ...Array.from(new Set(rejected.map((r) => r.run_id))).sort((a, b) => b - a).map(String)],
    [rejected],
  );

  const runFilenameMap = useMemo(() => {
    const m = new Map();
    for (const r of runs) m.set(r.run_id, r.source_filename);
    return m;
  }, [runs]);

  const filteredRejected = useMemo(() => {
    const q = failedSearch.trim().toLowerCase();
    return rejected.filter((r) => {
      if (runFilter !== "all" && String(r.run_id) !== String(runFilter)) return false;
      if (reasonFilter !== "all" && reasonCategory(r.rejection_reason) !== reasonFilter) return false;
      if (q) {
        const blob = [r.participant_name, r.program_name, r.comments, r.rejection_reason, r.submitted_date]
          .filter(Boolean).join(" ").toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }, [rejected, failedSearch, reasonFilter, runFilter]);

  // Reset failed-records pagination when filters change.
  useEffect(() => { setFailedPage(1); }, [failedSearch, reasonFilter, runFilter]);

  const failedTotalPages = Math.max(1, Math.ceil(filteredRejected.length / FAILED_PAGE_SIZE));
  const failedPageItems = filteredRejected.slice((failedPage - 1) * FAILED_PAGE_SIZE, failedPage * FAILED_PAGE_SIZE);

  // -- Aggregated KPIs ------------------------------------------------------
  const kpis = useMemo(() => {
    const total   = runs.length;
    const ok      = runs.filter((r) => r.status === "success").length;
    const fail    = runs.filter((r) => r.status === "failed").length;
    const running = runs.filter((r) => r.status === "running").length;
    const cleanedSum = runs.reduce((a, r) => a + (r.rows_cleaned || 0), 0);
    const rejectedSum = runs.reduce((a, r) => a + (r.rows_rejected || 0), 0);
    const durations = runs.map(durationSec).filter((x) => x != null);
    const avgDur = durations.length ? (durations.reduce((a, b) => a + b, 0) / durations.length) : null;
    const successRate = total > 0 ? Math.round((ok / total) * 100) : 0;
    const quality = (cleanedSum + rejectedSum) > 0 ? Math.round(cleanedSum / (cleanedSum + rejectedSum) * 100) : 0;
    return { total, ok, fail, running, cleanedSum, rejectedSum, avgDur, successRate, quality };
  }, [runs]);

  // -- Chart datasets -------------------------------------------------------
  const dailySeries = useMemo(() => {
    const range = RANGES.find((r) => r.key === rangeKey);
    const days = Math.min(range?.days ?? 30, 90);
    const buckets = new Map();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      buckets.set(key, {
        day: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        total: 0, success: 0, failed: 0, cleaned: 0, rejected: 0,
      });
    }
    for (const r of filteredRuns) {
      const key = (r.started_at || "").slice(0, 10);
      const row = buckets.get(key);
      if (!row) continue;
      row.total    += 1;
      row.success  += r.status === "success" ? 1 : 0;
      row.failed   += r.status === "failed"  ? 1 : 0;
      row.cleaned  += r.rows_cleaned  || 0;
      row.rejected += r.rows_rejected || 0;
    }
    return [...buckets.values()];
  }, [filteredRuns, rangeKey]);

  const throughputSeries = useMemo(
    () => filteredRuns.slice(0, 30).map((r) => ({
      run: `#${r.run_id}`,
      cleaned:  r.rows_cleaned  || 0,
      rejected: r.rows_rejected || 0,
    })).reverse(),
    [filteredRuns]
  );

  // -- Drawer ---------------------------------------------------------------
  const openDrawer = async (run) => {
    setOpenRun(run);
    setDrawerRejected([]);
    if (run.rows_rejected > 0) {
      setDrawerLoading(true);
      try {
        const rows = await etlService.getRejected(run.run_id, 100);
        setDrawerRejected(rows);
      } finally {
        setDrawerLoading(false);
      }
    }
  };

  // -- CSV export -----------------------------------------------------------
  const exportFailedCsv = () => {
    if (filteredRejected.length === 0) {
      toast.info("No failed records match your filters.");
      return;
    }
    etlService.downloadFailedRecordsCsv(filteredRejected);
    toast.success(`Exported ${filteredRejected.length} failed records.`);
  };

  // -- Render ---------------------------------------------------------------
  if (loading && runs.length === 0) {
    return (
      <>
        <div className="ph"><div><h2>ETL Analytics</h2><p>Loading run history…</p></div></div>
        <div className="stat-grid">{[1,2,3,4].map((i) => <Skeleton.CardSkel key={i} />)}</div>
        <Skeleton height={420} radius={16} />
      </>
    );
  }

  if (error && runs.length === 0) {
    return <Card><div className="card-pad"><Empty title="Unable to load" message={error} /></div></Card>;
  }

  return (
    <>
      <div className="ph">
        <div>
          <h2>ETL Analytics</h2>
          <p>Complete history, performance and data-quality across every pipeline run.</p>
        </div>
        <div className="ph-actions">
          <button className="btn btn-ghost" onClick={refresh}><RefreshCw size={14} /> Refresh</button>
          <Link to="/etl/upload" className="btn btn-primary"><UploadCloud size={14} /> New run</Link>
        </div>
      </div>

      {/* KPI strip */}
      <div className="stat-grid">
        {[
          { icon: Activity, label: "Lifetime runs",   value: kpis.total,    tint: "rgba(124,92,255,0.14)",
            trend: kpis.running ? { tone: "up", text: `${kpis.running} running` } : null },
          { icon: Gauge,    label: "Success rate",    value: `${kpis.successRate}%`, tint: "rgba(16,185,129,0.14)",
            trend: { tone: kpis.successRate >= 90 ? "up" : "flat", text: `${kpis.ok} ok · ${kpis.fail} failed` } },
          { icon: Database, label: "Records cleaned", value: kpis.cleanedSum.toLocaleString(), tint: "rgba(0,212,255,0.14)",
            trend: { tone: "flat", text: `${kpis.rejectedSum.toLocaleString()} rejected` } },
          { icon: Timer,    label: "Avg duration",    value: fmtDuration(kpis.avgDur), tint: "rgba(245,158,11,0.14)",
            trend: { tone: "flat", text: `Quality ${kpis.quality}%` } },
        ].map((t, i) => (
          <div key={i} className="stat" style={{ "--stat-tint": t.tint }}>
            <div className="stat-icon"><t.icon size={18} /></div>
            <div className="stat-label">{t.label}</div>
            <div className="stat-value">{t.value}</div>
            {t.trend && (
              <span className={`stat-trend ${t.trend.tone}`}>
                <Activity size={11} /> {t.trend.text}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Run-history filters */}
      <Card style={{ marginBottom: 16 }}>
        <div className="card-pad" style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 12 }}>
          <div className="input-wrap">
            <input
              className="input"
              placeholder="Filter runs by file name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)", pointerEvents: "none" }}>
              <Filter size={14} />
            </span>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setStatusFilter(f.key)}
                className={`pill ${statusFilter === f.key ? "brand" : ""}`}
                style={{ border: 0, padding: "6px 12px", cursor: "pointer" }}
              >
                {f.label}
              </button>
            ))}
          </div>
          <select className="select" value={rangeKey} onChange={(e) => setRangeKey(e.target.value)} style={{ minWidth: 160 }}>
            {RANGES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
          </select>
        </div>
      </Card>

      {/* Charts */}
      <div className="grid-2">
        <Card>
          <CardHeader title="Run frequency" subtitle="Total / successful / failed runs per day" />
          <CardBody>
            {dailySeries.length === 0 ? <Empty title="No data in this range" /> : (
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailySeries} margin={{ left: -8, right: 8 }}>
                    <defs>
                      <linearGradient id="gTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#7c5cff" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#7c5cff" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="day" stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: "var(--bg-elevated)", border: "1px solid var(--border-soft)", borderRadius: 10, color: "var(--text-primary)", fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11, color: "var(--text-secondary)" }} />
                    <Area type="monotone" dataKey="total"   name="Total"   stroke="#7c5cff" strokeWidth={2} fill="url(#gTotal)" isAnimationActive={false} />
                    <Area type="monotone" dataKey="success" name="Success" stroke="#10b981" strokeWidth={1.5} fillOpacity={0} isAnimationActive={false} />
                    <Area type="monotone" dataKey="failed"  name="Failed"  stroke="#ef4444" strokeWidth={1.5} fillOpacity={0} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Success vs failure" subtitle="Outcome counts per day" />
          <CardBody>
            {dailySeries.length === 0 ? <Empty title="No data in this range" /> : (
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailySeries} margin={{ left: -8, right: 8 }}>
                    <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                    <XAxis dataKey="day" stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: "var(--bg-elevated)", border: "1px solid var(--border-soft)", borderRadius: 10, color: "var(--text-primary)", fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11, color: "var(--text-secondary)" }} />
                    <Bar dataKey="success" stackId="a" fill="#10b981" radius={[6,6,0,0]} name="Success" isAnimationActive={false} />
                    <Bar dataKey="failed"  stackId="a" fill="#ef4444" radius={[6,6,0,0]} name="Failed" isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <Card style={{ marginTop: 16 }}>
        <CardHeader title="Throughput per run" subtitle="Cleaned vs rejected counts for the most recent runs" />
        <CardBody>
          {throughputSeries.length === 0 ? <Empty title="No runs to chart" /> : (
            <div style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={throughputSeries} margin={{ left: -8, right: 8 }}>
                  <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                  <XAxis dataKey="run" stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} stroke="var(--text-tertiary)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: "var(--bg-elevated)", border: "1px solid var(--border-soft)", borderRadius: 10, color: "var(--text-primary)", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11, color: "var(--text-secondary)" }} />
                  <Line type="monotone" dataKey="cleaned"  name="Cleaned"  stroke="#00d4ff" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
                  <Line type="monotone" dataKey="rejected" name="Rejected" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Run history table */}
      <Card style={{ marginTop: 16 }}>
        <CardHeader title="Run history" subtitle={`${filteredRuns.length} run${filteredRuns.length === 1 ? "" : "s"} in view`} />
        <div className="card-flush">
          {filteredRuns.length === 0 ? (
            <Empty title="No runs match your filters" message="Try a wider date range or clear the status filter." />
          ) : (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Run</th>
                    <th>Source</th>
                    <th>Started</th>
                    <th>Duration</th>
                    <th>Total</th>
                    <th>Cleaned</th>
                    <th>Rejected</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRuns.map((r) => (
                    <tr key={r.run_id}>
                      <td className="strong">#{r.run_id}</td>
                      <td>
                        <div className="row" style={{ gap: 8 }}>
                          <FileText size={13} className="muted" />
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 220 }} title={r.source_filename}>
                            {r.source_filename || "—"}
                          </span>
                        </div>
                      </td>
                      <td className="muted">{fmtDate(r.started_at)}</td>
                      <td>{fmtDuration(durationSec(r))}</td>
                      <td>{r.rows_total ?? 0}</td>
                      <td>{r.rows_cleaned ?? 0}</td>
                      <td>
                        {r.rows_rejected > 0
                          ? <button
                              className="pill danger"
                              style={{ border: 0, cursor: "pointer" }}
                              onClick={() => { setRunFilter(String(r.run_id)); document.getElementById("failed-records-anchor")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                              data-tooltip="Show rejected rows for this run"
                            >
                              {r.rows_rejected} <ChevronsRight size={11} />
                            </button>
                          : <span className="muted">0</span>}
                      </td>
                      <td>{statusPill(r.status)}</td>
                      <td style={{ textAlign: "right" }}>
                        <div className="row" style={{ gap: 4, justifyContent: "flex-end" }}>
                          {r.status === "success" && (
                            <>
                              <a className="icon-btn" data-tooltip="Excel report" href={etlService.downloadReportUrl("xlsx", r.run_id)}>
                                <Download size={13} />
                              </a>
                              <a className="icon-btn" data-tooltip="CSV report" href={etlService.downloadReportUrl("csv", r.run_id)}>
                                <FileText size={13} />
                              </a>
                            </>
                          )}
                          <button className="icon-btn" onClick={() => openDrawer(r)} data-tooltip="View details">
                            <ChevronRight size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      {/* ---- Failed Records section ----------------------------------- */}
      <div id="failed-records-anchor" />
      <Card style={{ marginTop: 16 }}>
        <CardHeader
          title="Failed records"
          subtitle="Rows that were rejected by the pipeline across all runs"
          right={
            <div className="row" style={{ gap: 8 }}>
              <span className="pill danger">
                {rejected.length} total
              </span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={exportFailedCsv}
                disabled={rejected.length === 0}
              >
                <Download size={13} /> Export CSV
              </button>
            </div>
          }
        />

        <div className="card-pad" style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 12 }}>
          <div className="input-wrap">
            <input
              className="input"
              placeholder="Search name, program, comment or reason…"
              value={failedSearch}
              onChange={(e) => setFailedSearch(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)", pointerEvents: "none" }}>
              <SearchIcon size={14} />
            </span>
          </div>
          <select className="select" value={reasonFilter} onChange={(e) => setReasonFilter(e.target.value)} style={{ minWidth: 180 }}>
            {reasonCategories.map((r) => (
              <option key={r} value={r}>{r === "all" ? "All reasons" : r}</option>
            ))}
          </select>
          <select className="select" value={runFilter} onChange={(e) => setRunFilter(e.target.value)} style={{ minWidth: 160 }}>
            {runOptions.map((r) => (
              <option key={r} value={r}>{r === "all" ? "All runs" : `Run #${r}`}</option>
            ))}
          </select>
        </div>

        <div className="card-flush">
          {rejectedLoading ? (
            <div style={{ padding: 20 }}>
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} height={36} radius={8} style={{ marginBottom: 8 }} />)}
            </div>
          ) : filteredRejected.length === 0 ? (
            <Empty
              title={rejected.length === 0 ? "No failed records yet" : "No rows match your filters"}
              message={rejected.length === 0 ? "Once a row fails validation it'll show up here, with the reason." : "Try clearing search or changing the reason / run filter."}
            />
          ) : (
            <>
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Run</th>
                      <th>Source file</th>
                      <th>Participant</th>
                      <th>Program</th>
                      <th>Rating</th>
                      <th>Submitted</th>
                      <th>Reason</th>
                      <th>Rejected at</th>
                    </tr>
                  </thead>
                  <tbody>
                    {failedPageItems.map((r) => (
                      <tr key={r.reject_id}>
                        <td className="strong">#{r.run_id}</td>
                        <td className="muted">
                          <span style={{ display: "inline-block", maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", verticalAlign: "bottom" }}>
                            {runFilenameMap.get(r.run_id) || "—"}
                          </span>
                        </td>
                        <td>{r.participant_name || <span className="muted">—</span>}</td>
                        <td>{r.program_name || <span className="muted">—</span>}</td>
                        <td>{r.rating || <span className="muted">—</span>}</td>
                        <td className="muted">{r.submitted_date || "—"}</td>
                        <td>
                          <Pill tone="danger">{r.rejection_reason}</Pill>
                        </td>
                        <td className="muted">{fmtDate(r.rejected_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="row between" style={{ padding: "12px 20px", borderTop: "1px solid var(--border-subtle)" }}>
                <span className="muted text-tiny">
                  Showing {(failedPage - 1) * FAILED_PAGE_SIZE + 1}–{Math.min(failedPage * FAILED_PAGE_SIZE, filteredRejected.length)} of {filteredRejected.length}
                </span>
                <div className="row" style={{ gap: 6 }}>
                  <button
                    className="icon-btn"
                    disabled={failedPage === 1}
                    onClick={() => setFailedPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="text-sm" style={{ minWidth: 90, textAlign: "center", color: "var(--text-secondary)" }}>
                    Page <strong style={{ color: "var(--text-primary)" }}>{failedPage}</strong> / {failedTotalPages}
                  </span>
                  <button
                    className="icon-btn"
                    disabled={failedPage === failedTotalPages}
                    onClick={() => setFailedPage((p) => Math.min(failedTotalPages, p + 1))}
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </Card>

      {/* Drawer */}
      <AnimatePresence>
        {openRun && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onMouseDown={(e) => { if (e.target === e.currentTarget) setOpenRun(null); }}
            style={{ alignItems: "stretch", justifyContent: "flex-end" }}
          >
            <motion.aside
              initial={{ x: 480 }}
              animate={{ x: 0 }}
              exit={{ x: 480 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              style={{
                width: "min(560px, 100%)",
                height: "100vh",
                background: "var(--bg-elevated)",
                borderLeft: "1px solid var(--border-soft)",
                boxShadow: "var(--shadow-lg)",
                overflowY: "auto",
              }}
            >
              <div style={{ position: "sticky", top: 0, background: "var(--bg-elevated)", borderBottom: "1px solid var(--border-subtle)", padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", zIndex: 1 }}>
                <div>
                  <div className="strong" style={{ fontSize: 15 }}>ETL Run #{openRun.run_id}</div>
                  <div className="muted text-tiny" style={{ marginTop: 2 }}>{openRun.source_filename}</div>
                </div>
                <button className="icon-btn" onClick={() => setOpenRun(null)}><X size={14} /></button>
              </div>

              <div style={{ padding: 18 }}>
                <div className="row wrap" style={{ gap: 6, marginBottom: 12 }}>
                  {statusPill(openRun.status)}
                  <Pill>{fmtDuration(durationSec(openRun))}</Pill>
                  <Pill>{openRun.rows_total ?? 0} rows</Pill>
                </div>

                <dl style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: "6px 16px", margin: 0, fontSize: 13 }}>
                  <DT label="Started"  value={fmtDate(openRun.started_at)} />
                  <DT label="Finished" value={fmtDate(openRun.finished_at)} />
                  <DT label="Cleaned"  value={openRun.rows_cleaned ?? 0} />
                  <DT label="Rejected" value={openRun.rows_rejected ?? 0} />
                </dl>

                {openRun.error_message && (
                  <div
                    style={{
                      marginTop: 14, padding: 12, borderRadius: 10,
                      background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)",
                      color: "var(--danger)", fontSize: 12.5, lineHeight: 1.55,
                      display: "flex", gap: 8,
                    }}
                  >
                    <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                    <pre style={{ margin: 0, fontFamily: "var(--font-mono)", whiteSpace: "pre-wrap", color: "inherit" }}>
                      {openRun.error_message}
                    </pre>
                  </div>
                )}

                {openRun.status === "success" && (
                  <div className="row" style={{ gap: 8, marginTop: 14 }}>
                    <a className="btn btn-primary btn-sm" href={etlService.downloadReportUrl("xlsx", openRun.run_id)}>
                      <Download size={13} /> Download Excel
                    </a>
                    <a className="btn btn-secondary btn-sm" href={etlService.downloadReportUrl("csv", openRun.run_id)}>
                      <Download size={13} /> Download CSV
                    </a>
                  </div>
                )}

                <h4 style={{ margin: "20px 0 8px", fontSize: 13, color: "var(--text-primary)" }}>
                  Rejected rows {openRun.rows_rejected ? `(${drawerRejected.length} preview)` : ""}
                </h4>
                {openRun.rows_rejected === 0 ? (
                  <div className="muted text-sm">No rows were rejected in this run.</div>
                ) : drawerLoading ? (
                  <Skeleton height={120} radius={10} />
                ) : (
                  <div className="tbl-wrap" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
                    <table className="tbl">
                      <thead>
                        <tr><th>Participant</th><th>Program</th><th>Rating</th><th>Reason</th></tr>
                      </thead>
                      <tbody>
                        {drawerRejected.map((r) => (
                          <tr key={r.reject_id}>
                            <td>{r.participant_name || "—"}</td>
                            <td>{r.program_name || "—"}</td>
                            <td>{r.rating || "—"}</td>
                            <td><Pill tone="danger">{r.rejection_reason}</Pill></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function DT({ label, value }) {
  return (
    <>
      <dt className="muted" style={{ fontSize: 12 }}>{label}</dt>
      <dd style={{ margin: 0, fontSize: 13, color: "var(--text-primary)" }}>{value}</dd>
    </>
  );
}
