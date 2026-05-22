/**
 * ETL service — Phase-2 pipeline endpoints with a thin cache.
 *
 * Anything that *changes* server state (upload, run-etl) invalidates the cache
 * so the Dashboard, Analytics, and ETL-Analytics pages reflect the new run
 * without a manual refresh.
 */

import api from "../api";
import { cached, cacheInvalidate } from "./cache";

const KEYS = {
  runs:       (limit) => `etl:runs:${limit}`,
  run:        (id) => `etl:run:${id}`,
  analytics:  (runId) => `etl:analytics:${runId || "latest"}`,
  rejected:   (runId, limit) => `etl:rejected:${runId || "all"}:${limit}`,
};

function invalidateAllEtl() {
  cacheInvalidate("etl:");
  // Cleaned rows show up in /feedback and /stats so flush those too.
  cacheInvalidate("feedback:");
}

export const etlService = {
  /** One-shot upload + run (multipart). */
  uploadAndRun: async (file, onUploadProgress) => {
    const fd = new FormData();
    fd.append("file", file);
    const { data } = await api.post("/run-etl", fd, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
      timeout: 60000,
    });
    invalidateAllEtl();
    return data;
  },

  /** Stage a file without processing it. */
  upload: async (file, onUploadProgress) => {
    const fd = new FormData();
    fd.append("file", file);
    const { data } = await api.post("/upload-feedback", fd, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
      timeout: 60000,
    });
    return data;
  },

  /** Trigger ETL for a previously-uploaded file. */
  runEtl: async (storedFilename, originalFilename) => {
    const { data } = await api.post("/run-etl", {
      stored_filename: storedFilename,
      original_filename: originalFilename,
    });
    invalidateAllEtl();
    return data;
  },

  getAnalytics: (runId) =>
    cached(KEYS.analytics(runId), () => {
      const params = runId ? { run_id: runId } : {};
      return api.get("/analytics-summary", { params }).then((r) => r.data);
    }),

  listRuns: (limit = 50) =>
    cached(KEYS.runs(limit), () =>
      api.get("/etl-runs", { params: { limit } }).then((r) => r.data),
    ),

  getRun: (runId) =>
    cached(KEYS.run(runId), () => api.get(`/etl-runs/${runId}`).then((r) => r.data)),

  /** Backwards-compat alias used by the existing per-run drawer. */
  getRejected: (runId, limit = 200) =>
    cached(KEYS.rejected(runId, limit), () => {
      const params = { limit };
      if (runId) params.run_id = runId;
      return api.get("/rejected-feedback", { params }).then((r) => r.data);
    }),

  /** Aggregate failed records across all runs — used by the new Failed Records section. */
  getAllRejected: (limit = 1000) =>
    cached(KEYS.rejected(null, limit), () =>
      api.get("/rejected-feedback", { params: { limit } }).then((r) => r.data),
    ),

  /** Direct download URL for the per-run analytics report. */
  downloadReportUrl: (format = "xlsx", runId = null) => {
    const base = (process.env.REACT_APP_API_URL || "http://localhost:8000").replace(/\/$/, "");
    const q = new URLSearchParams({ format });
    if (runId) q.set("run_id", runId);
    return `${base}/download-report?${q.toString()}`;
  },

  /**
   * Client-side CSV export of failed records — the backend already returns
   * JSON via /rejected-feedback, so we render a CSV blob in the browser to
   * avoid adding a second endpoint just for downloads.
   */
  downloadFailedRecordsCsv: (records) => {
    const headers = [
      "reject_id", "run_id", "participant_name", "program_name",
      "rating", "comments", "submitted_date", "rejection_reason", "rejected_at",
    ];
    const escape = (v) => {
      if (v == null) return "";
      const s = String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [headers.join(",")];
    for (const r of records) lines.push(headers.map((h) => escape(r[h])).join(","));
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `failed_records_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  invalidate: invalidateAllEtl,
};
