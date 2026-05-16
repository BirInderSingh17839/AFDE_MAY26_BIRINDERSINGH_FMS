import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2, User, BookOpen, Calendar, MessageSquare } from "lucide-react";

import { feedbackService } from "../services/feedbackService";
import RatingStars from "../components/RatingStars";
import Badge, { ratingVariant, ratingLabel } from "../components/Badge";
import ConfirmDialog from "../components/ConfirmDialog";
import Skeleton from "../components/Skeleton";
import { useToast } from "../contexts/ToastContext";

function FeedbackDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const toast = useToast();

  useEffect(() => {
    async function load() {
      try {
        const data = await feedbackService.getById(id);
        setFeedback(data);
      } catch (err) {
        setError(err.response?.status === 404 ? "Feedback not found." : "Failed to load feedback.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const handleDelete = async () => {
    try {
      await feedbackService.remove(id);
      toast.success(`Feedback #${id} deleted`);
      navigate("/feedback");
    } catch {
      toast.error("Failed to delete feedback");
      setConfirmOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Skeleton height={20} width="30%" />
          <Skeleton height={28} width="60%" />
          <Skeleton height={14} width="80%" />
          <Skeleton height={14} width="70%" />
        </div>
      </div>
    );
  }

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!feedback) return null;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-text">
          <h2>Feedback #{feedback.feedback_id}</h2>
          <p>Submitted by {feedback.participant_name}</p>
        </div>
        <div className="page-header-actions">
          <Link to="/feedback" className="btn btn-secondary">
            <ArrowLeft size={16} /> Back
          </Link>
          <Link to={`/feedback/${feedback.feedback_id}/edit`} className="btn btn-primary">
            <Pencil size={16} /> Edit
          </Link>
          <button className="btn btn-danger" onClick={() => setConfirmOpen(true)}>
            <Trash2 size={16} /> Delete
          </button>
        </div>
      </div>

      <div className="card">
        <div
          className="card-body"
          style={{
            background: "linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)",
            display: "flex",
            alignItems: "center",
            gap: 24,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              width: 70,
              height: 70,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #4f46e5, #818cf8)",
              color: "white",
              display: "grid",
              placeItems: "center",
              fontSize: 24,
              fontWeight: 700,
              boxShadow: "var(--shadow-md)",
            }}
          >
            {feedback.participant_name
              .split(/\s+/)
              .map((p) => p[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 12, color: "var(--color-primary-dark)", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>
              {feedback.program_name}
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>
              {feedback.participant_name}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
              <RatingStars value={feedback.rating} size="lg" />
              <Badge variant={ratingVariant(feedback.rating)}>
                {feedback.rating} / 5 — {ratingLabel(feedback.rating)}
              </Badge>
            </div>
          </div>
        </div>

        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-row">
              <span className="detail-label">
                <User size={11} style={{ verticalAlign: -1, marginRight: 4 }} /> Participant
              </span>
              <span className="detail-value">{feedback.participant_name}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">
                <BookOpen size={11} style={{ verticalAlign: -1, marginRight: 4 }} /> Program
              </span>
              <span className="detail-value">{feedback.program_name}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Rating</span>
              <span className="detail-value">
                <RatingStars value={feedback.rating} /> &nbsp;
                <strong>{feedback.rating}</strong>{" "}
                <span className="text-muted">— {ratingLabel(feedback.rating)}</span>
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">
                <Calendar size={11} style={{ verticalAlign: -1, marginRight: 4 }} /> Submitted At
              </span>
              <span className="detail-value">{new Date(feedback.submitted_at).toLocaleString()}</span>
            </div>
          </div>

          <div style={{ marginTop: 24 }}>
            <div className="detail-label">
              <MessageSquare size={11} style={{ verticalAlign: -1, marginRight: 4 }} /> Comments
            </div>
            <div
              style={{
                marginTop: 8,
                padding: 16,
                background: "var(--bg-muted)",
                borderRadius: "var(--radius-md)",
                fontSize: 15,
                color: feedback.comments ? "var(--text-primary)" : "var(--text-muted)",
                fontStyle: feedback.comments ? "normal" : "italic",
                whiteSpace: "pre-wrap",
              }}
            >
              {feedback.comments || "No comments provided"}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this feedback?"
        message={`You are about to delete feedback #${feedback.feedback_id}. This cannot be undone.`}
        destructive
        confirmText="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export default FeedbackDetails;
