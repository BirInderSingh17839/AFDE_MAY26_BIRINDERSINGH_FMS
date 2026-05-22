import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search, RefreshCw, Filter, Sparkles, Trash2, Pencil, Eye,
  ChevronLeft, ChevronRight, X,
} from "lucide-react";

import { feedbackService } from "../services/feedbackService";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { Card } from "../components/ui/Card";
import Skeleton from "../components/ui/Skeleton";
import Empty from "../components/ui/Empty";
import Stars, { ratingTone, ratingLabel } from "../components/ui/Stars";
import Pill from "../components/ui/Pill";
import Modal from "../components/ui/Modal";
import Button from "../components/ui/Button";

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #7c5cff, #00d4ff)",
  "linear-gradient(135deg, #ff5f96, #ffba56)",
  "linear-gradient(135deg, #00d4ff, #10b981)",
  "linear-gradient(135deg, #4f6dff, #7c5cff)",
  "linear-gradient(135deg, #f59e0b, #ef4444)",
  "linear-gradient(135deg, #10b981, #00d4ff)",
];

function avatarBg(seed = "") {
  const i = (seed.charCodeAt(0) || 0) % AVATAR_GRADIENTS.length;
  return AVATAR_GRADIENTS[i];
}

function initials(name = "") {
  return name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "?";
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

const PAGE_SIZE = 12;

export default function FeedbackList() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState(null);
  const [programFilter, setProgramFilter] = useState("");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const data = await feedbackService.getAll();
      setItems(data);
    } catch {
      setError("Could not load reviews — is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const programs = useMemo(
    () => Array.from(new Set(items.map((f) => f.program_name))).sort(),
    [items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((f) => {
      if (ratingFilter && f.rating !== ratingFilter) return false;
      if (programFilter && f.program_name !== programFilter) return false;
      if (!q) return true;
      return (
        f.participant_name.toLowerCase().includes(q) ||
        f.program_name.toLowerCase().includes(q) ||
        (f.comments || "").toLowerCase().includes(q)
      );
    });
  }, [items, query, ratingFilter, programFilter]);

  useEffect(() => { setPage(1); }, [query, ratingFilter, programFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const onConfirmDelete = async () => {
    if (!toDelete) return;
    try {
      await feedbackService.remove(toDelete.feedback_id);
      setItems((prev) => prev.filter((f) => f.feedback_id !== toDelete.feedback_id));
      toast.success(`Review #${toDelete.feedback_id} deleted`);
    } catch {
      toast.error("Failed to delete review");
    } finally {
      setToDelete(null);
    }
  };

  return (
    <>
      <div className="ph">
        <div>
          <h2>{isAdmin ? "All Reviews" : "Browse Reviews"}</h2>
          <p>{loading ? "Loading…" : `${filtered.length} of ${items.length} review${items.length === 1 ? "" : "s"}`}</p>
        </div>
        <div className="ph-actions">
          <button className="btn btn-secondary" onClick={load} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
          {isAdmin && (
            <Link to="/submit" className="btn btn-primary"><Sparkles size={14} /> New review</Link>
          )}
        </div>
      </div>

      {/* Filter bar */}
      <Card style={{ marginBottom: 18 }}>
        <div className="card-pad" style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 12, alignItems: "center" }}>
          <div className="input-wrap">
            <input
              className="input"
              type="text"
              placeholder="Search by name, program or comment…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)", pointerEvents: "none" }}>
              <Search size={15} />
            </span>
          </div>
          <select
            className="select"
            value={programFilter}
            onChange={(e) => setProgramFilter(e.target.value)}
            style={{ minWidth: 200 }}
          >
            <option value="">All programs</option>
            {programs.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <div className="row" style={{ gap: 6 }}>
            <span className="muted text-tiny" style={{ marginRight: 4 }}><Filter size={11} /></span>
            {[1, 2, 3, 4, 5].map((r) => (
              <button
                key={r}
                onClick={() => setRatingFilter(ratingFilter === r ? null : r)}
                className={`pill ${ratingFilter === r ? "brand" : ""}`}
                style={{ border: "none", padding: "5px 10px", cursor: "pointer" }}
              >
                {r}★
              </button>
            ))}
            {(ratingFilter || programFilter || query) && (
              <button
                onClick={() => { setRatingFilter(null); setProgramFilter(""); setQuery(""); }}
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                data-tooltip="Clear filters"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </Card>

      {error && (
        <Card><div className="card-pad"><Empty title="Unable to load" message={error} /></div></Card>
      )}

      {loading ? (
        <div className="review-grid">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton.CardSkel key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <Empty title="No reviews match" message="Try adjusting your filters or clearing the search." />
        </Card>
      ) : (
        <>
          <div className="review-grid">
            {pageItems.map((f) => (
              <div
                key={f.feedback_id}
                className="review-card"
              >
                <div className="review-card-head">
                  <div className="review-avatar" style={{ background: avatarBg(f.participant_name) }}>
                    {initials(f.participant_name)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="review-card-name">{f.participant_name}</div>
                    <div className="review-card-prog" title={f.program_name}>{f.program_name}</div>
                  </div>
                  <Pill tone={ratingTone(f.rating)}>{f.rating}★ {ratingLabel(f.rating)}</Pill>
                </div>
                {f.comments && <p className="review-comment">{f.comments}</p>}
                <div className="review-meta">
                  <Stars value={f.rating} size={13} />
                  <span>{formatDate(f.submitted_at)}</span>
                </div>

                <div className="row" style={{ gap: 6, marginTop: 12, justifyContent: "flex-end" }}>
                  <Link to={`/feedback/${f.feedback_id}`} className="btn btn-ghost btn-sm">
                    <Eye size={13} /> View
                  </Link>
                  {isAdmin && (
                    <>
                      <Link to={`/feedback/${f.feedback_id}/edit`} className="btn btn-ghost btn-sm">
                        <Pencil size={13} /> Edit
                      </Link>
                      <button
                        onClick={() => setToDelete(f)}
                        className="btn btn-ghost btn-sm"
                        style={{ color: "var(--danger)" }}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="row between" style={{ marginTop: 18 }}>
            <span className="muted text-tiny">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div className="row" style={{ gap: 6 }}>
              <button className="icon-btn" disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                <ChevronLeft size={15} />
              </button>
              <span className="text-sm" style={{ minWidth: 80, textAlign: "center", color: "var(--text-secondary)" }}>
                Page <strong style={{ color: "var(--text-primary)" }}>{page}</strong> of {totalPages}
              </span>
              <button className="icon-btn" disabled={page === totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </>
      )}

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete this review?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)}>Cancel</Button>
            <Button variant="danger" onClick={onConfirmDelete}>Delete</Button>
          </>
        }
      >
        {toDelete && (
          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 13.5, lineHeight: 1.55 }}>
            You're about to permanently delete review <strong>#{toDelete.feedback_id}</strong> from{" "}
            <strong>{toDelete.participant_name}</strong>. This action cannot be undone.
          </p>
        )}
      </Modal>
    </>
  );
}
