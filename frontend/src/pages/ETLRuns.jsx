import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, AlertTriangle, RefreshCw, Eye, Upload, Download } from "lucide-react";

import { etlService } from "../services/etlService";
import EmptyState from "../components/EmptyState";
import Skeleton from "../components/Skeleton";

function statusBadge(status) {
  if (status === "success")
    return <span style={pill("#dcfce7", "#166534")}><CheckCircle2 size={12} /> success</span>;
  if (status === "failed")
    return <span style={pill("#fee2e2", "#991b1b")}><AlertTriangle size={12} /> failed</span>;
  return <span style={pill("#e0e7ff", "#3730a3")}><Clock size={12} /> {status}</span>;
}

function pill(bg, color) {
  return {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    background: bg,
    color,
    padding: "2px 10px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 600,
  };
}

function formatDate(s) {
  if (!s) return "—";
  return new Date(s).toLocaleString();
}

function ETLRuns() {
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [rejected, setRejected] = useState([]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await etlService.listRuns(50);
      setRuns(r);
      if (r.length && !selected) {
        setSelected(r[0]);
        await loadRejected(r[0].run_id);
      }
    } catch {
      setError("Failed to load ETL runs.");
    } finally {
      setLoading(false);
    }
  };

  const loadRejected = async (runId) => {
    try {
      const data = await etlService.getRejected(runId, 100);
      setRejected(data);
    } catch {
      setRejected([]);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <>
        <div className="page-header">
          <div className="page-header-text">
            <h2>ETL Run History</h2>
            <p>Loading…</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <Skeleton height={200} />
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
          <h2>ETL Run History</h2>
          <p>Audit trail of all ETL jobs and their outcomes.</p>
        </div>
        <div className="page-header-actions" style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-ghost" onClick={load}>
            <RefreshCw size={14} /> Refresh
          </button>
          <Link to="/etl/upload" className="btn btn-primary">
            <Upload size={14} /> Upload Dataset
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3>All Runs</h3>
            <div className="card-header-subtitle">Most recent first</div>
          </div>
        </div>
        <div className="card-flush">
          {runs.length === 0 ? (
            <EmptyState
              title="No ETL runs yet"
              message="Upload a dataset to get started."
              action={
                <Link to="/etl/upload" className="btn btn-primary btn-sm">
                  <Upload size={14} /> Upload
                </Link>
              }
            />
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Run</th>
                    <th>Source</th>
                    <th>Started</th>
                    <th>Finished</th>
                    <th>Status</th>
                    <th>Total</th>
                    <th>Cleaned</th>
                    <th>Rejected</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.run_id}>
                      <td>#{r.run_id}</td>
                      <td><span className="cell-strong">{r.source_filename || "—"}</span></td>
                      <td>{formatDate(r.started_at)}</td>
                      <td>{formatDate(r.finished_at)}</td>
                      <td>{statusBadge(r.status)}</td>
                      <td>{r.rows_total}</td>
                      <td>{r.rows_cleaned}</td>
                      <td>{r.rows_rejected}</td>
                      <td style={{ display: "flex", gap: 6 }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            setSelected(r);
                            loadRejected(r.run_id);
                          }}
                        >
                          <Eye size={14} /> View
                        </button>
                        {r.status === "success" && (
                          <a
                            className="btn btn-ghost btn-sm"
                            href={etlService.downloadReportUrl("xlsx", r.run_id)}
                          >
                            <Download size={14} />
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selected && (
        <div className="card" style={{ marginTop: "var(--space-4)" }}>
          <div className="card-header">
            <div>
              <h3>Rejected Rows — Run #{selected.run_id}</h3>
              <div className="card-header-subtitle">
                Rows that failed validation, with rejection reason
              </div>
            </div>
          </div>
          <div className="card-flush">
            {rejected.length === 0 ? (
              <EmptyState title="No rejected rows for this run" />
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Participant</th>
                      <th>Program</th>
                      <th>Rating</th>
                      <th>Submitted</th>
                      <th>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rejected.map((r) => (
                      <tr key={r.reject_id}>
                        <td>{r.participant_name || "—"}</td>
                        <td>{r.program_name || "—"}</td>
                        <td>{r.rating || "—"}</td>
                        <td>{r.submitted_date || "—"}</td>
                        <td>
                          <span style={pill("#fef2f2", "#991b1b")}>{r.rejection_reason}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default ETLRuns;
