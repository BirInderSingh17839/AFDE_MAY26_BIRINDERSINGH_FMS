import React, { useCallback, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud, FileSpreadsheet, AlertTriangle, CheckCircle2,
  BarChart3, Download, Sparkles, Loader2,
} from "lucide-react";

import { etlService } from "../services/etlService";
import { useToast } from "../contexts/ToastContext";
import { Card, CardHeader, CardBody } from "../components/ui/Card";
import Button from "../components/ui/Button";
import Pill from "../components/ui/Pill";

const ALLOWED = [".csv", ".xlsx", ".xls"];

function bytes(n) {
  if (!n) return "0 B";
  const u = ["B", "KB", "MB", "GB"];
  let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i += 1; }
  return `${n.toFixed(1)} ${u[i]}`;
}

export default function ETLUpload() {
  const navigate = useNavigate();
  const toast = useToast();
  const inputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const acceptFile = useCallback((f) => {
    setError(null); setResult(null);
    if (!f) return;
    const ext = "." + (f.name.split(".").pop() || "").toLowerCase();
    if (!ALLOWED.includes(ext)) {
      setError(`Unsupported file type ${ext}. Allowed: ${ALLOWED.join(", ")}`);
      return;
    }
    setFile(f);
  }, []);

  const onDrop = (e) => {
    e.preventDefault(); setDrag(false);
    acceptFile(e.dataTransfer.files?.[0]);
  };

  const run = async () => {
    if (!file) return;
    setBusy(true); setError(null); setProgress(0);
    try {
      const data = await etlService.uploadAndRun(file, (e) => {
        if (e.total) setProgress(Math.round((e.loaded * 100) / e.total));
      });
      setResult(data);
      toast.success(`ETL completed — ${data.rows_cleaned} cleaned, ${data.rows_rejected} rejected.`);
    } catch (err) {
      const msg = err?.response?.data?.detail?.error_message
                || err?.response?.data?.detail
                || err?.message
                || "Upload failed.";
      setError(typeof msg === "string" ? msg : JSON.stringify(msg));
      toast.error("ETL run failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="ph">
        <div>
          <h2>Upload &amp; Process</h2>
          <p>Drop a CSV or Excel file to run the validation, cleaning and analytics pipeline.</p>
        </div>
        <div className="ph-actions">
          <Link to="/etl/analytics" className="btn btn-secondary"><BarChart3 size={14} /> ETL Analytics</Link>
        </div>
      </div>

      <div className="grid-2">
        <Card>
          <CardHeader title="Drop dataset" subtitle="CSV, XLSX, or XLS up to 25 MB" />
          <CardBody>
            <div
              className={`dropzone ${drag ? "is-drag" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
            >
              <div className="dropzone-icon"><UploadCloud size={26} /></div>
              <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)" }}>
                Drag &amp; drop your file here
              </div>
              <div className="muted text-sm" style={{ marginTop: 4 }}>
                or click below to browse
              </div>
              <input
                ref={inputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => acceptFile(e.target.files?.[0])}
                style={{ display: "none" }}
              />
              <Button
                variant="primary"
                onClick={() => inputRef.current?.click()}
                style={{ marginTop: 14 }}
              >
                <UploadCloud size={14} /> Choose file
              </Button>
            </div>

            <AnimatePresence>
              {file && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  style={{
                    marginTop: 14,
                    display: "flex", gap: 12, alignItems: "center",
                    padding: 12, borderRadius: 12, border: "1px solid var(--border-subtle)",
                    background: "var(--bg-surface)",
                  }}
                >
                  <div style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: "var(--bg-muted)", color: "var(--accent-a)",
                    display: "grid", placeItems: "center",
                  }}>
                    <FileSpreadsheet size={18} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="strong" style={{ fontSize: 13.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {file.name}
                    </div>
                    <div className="muted text-tiny" style={{ marginTop: 2 }}>{bytes(file.size)}</div>
                  </div>
                  <Button variant="ghost" onClick={() => setFile(null)} disabled={busy}>Remove</Button>
                  <Button variant="primary" onClick={run} loading={busy}>
                    <Sparkles size={14} /> Run ETL
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>

            {busy && progress > 0 && progress < 100 && (
              <div style={{ marginTop: 12 }}>
                <div className="progress"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
                <div className="muted text-tiny" style={{ marginTop: 4 }}>Uploading… {progress}%</div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                style={{
                  marginTop: 14, padding: 12, borderRadius: 10,
                  background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)",
                  color: "var(--danger)", fontSize: 13,
                  display: "flex", gap: 8, alignItems: "flex-start",
                }}
              >
                <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Required columns" subtitle="Headers are case-insensitive and may be in any order" />
          <CardBody>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {[
                ["participant_name", "Trimmed and title-cased automatically"],
                ["program_name",     "Trimmed and title-cased automatically"],
                ["rating",           "Integer 1-5; values outside the range are clipped or rejected"],
                ["comments",         "Optional; whitespace normalised; sentiment derived"],
                ["submitted_date",   "Accepts ISO, dd/mm/yyyy, mm-dd-yyyy and more"],
              ].map(([col, hint]) => (
                <li key={col} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "10px 0", borderBottom: "1px solid var(--border-subtle)" }}>
                  <code style={{
                    fontFamily: "var(--font-mono)",
                    background: "var(--bg-muted)",
                    border: "1px solid var(--border-subtle)",
                    padding: "2px 8px", borderRadius: 6,
                    fontSize: 11.5, color: "var(--text-primary)",
                    flexShrink: 0,
                  }}>{col}</code>
                  <span className="muted text-sm">{hint}</span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>

      {/* Run result */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            style={{ marginTop: 18 }}
          >
            <Card>
              <CardHeader
                title={`ETL Run #${result.run_id}`}
                subtitle={`Source: ${result.source_filename}`}
                right={
                  <div className="row" style={{ gap: 8 }}>
                    <a className="btn btn-secondary btn-sm" href={etlService.downloadReportUrl("xlsx", result.run_id)}>
                      <Download size={13} /> Excel
                    </a>
                    <a className="btn btn-secondary btn-sm" href={etlService.downloadReportUrl("csv", result.run_id)}>
                      <Download size={13} /> CSV
                    </a>
                    <Pill tone="success" dot>Success</Pill>
                  </div>
                }
              />
              <CardBody>
                <div className="grid-3">
                  <RunStat label="Rows received" value={result.rows_total} tone="info" />
                  <RunStat label="Cleaned"        value={result.rows_cleaned} tone="success" />
                  <RunStat label="Rejected"       value={result.rows_rejected} tone="danger" />
                </div>
                <div className="row" style={{ gap: 10, marginTop: 16 }}>
                  <Button variant="primary" onClick={() => navigate("/analytics")}>
                    <BarChart3 size={14} /> Open analytics
                  </Button>
                  <Link to="/etl/analytics" className="btn btn-ghost">View ETL history</Link>
                </div>
              </CardBody>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function RunStat({ label, value, tone = "info" }) {
  const colorMap = { success: "var(--success)", danger: "var(--danger)", info: "var(--info)" };
  const bgMap    = { success: "rgba(16,185,129,0.10)", danger: "rgba(239,68,68,0.10)", info: "rgba(6,182,212,0.10)" };
  return (
    <div className="stat" style={{ "--stat-tint": bgMap[tone] }}>
      <div className="stat-icon" style={{ color: colorMap[tone] }}>
        <CheckCircle2 size={18} />
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}
