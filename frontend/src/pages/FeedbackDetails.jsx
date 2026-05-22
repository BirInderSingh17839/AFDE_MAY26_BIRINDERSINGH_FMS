import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Pencil, Trash2, Calendar, MessageSquare, User, BookOpen } from "lucide-react";

import { feedbackService } from "../services/feedbackService";
import { useToast } from "../contexts/ToastContext";
import { useAuth } from "../contexts/AuthContext";
import { Card, CardBody, CardHeader } from "../components/ui/Card";
import Pill from "../components/ui/Pill";
import Stars, { ratingLabel, ratingTone } from "../components/ui/Stars";
import Modal from "../components/ui/Modal";
import Skeleton from "../components/ui/Skeleton";
import Button from "../components/ui/Button";

function initials(name = "") {
  return name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "?";
}

export default function FeedbackDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { isAdmin } = useAuth();
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setFeedback(await feedbackService.getById(id));
      } catch (err) {
        setError(err?.response?.status === 404 ? "Review not found." : "Failed to load review.");
      }
    })();
  }, [id]);

  const handleDelete = async () => {
    try {
      await feedbackService.remove(id);
      toast.success(`Review #${id} deleted`);
      navigate("/feedback");
    } catch {
      toast.error("Failed to delete review");
      setConfirmOpen(false);
    }
  };

  if (error) return <Card><div className="card-pad"><p style={{ color: "var(--danger)" }}>{error}</p></div></Card>;
  if (!feedback) return (
    <div className="stack">
      <Skeleton height={20} width="30%" />
      <Skeleton height={260} radius={16} />
    </div>
  );

  return (
    <>
      <div className="ph">
        <div>
          <h2>Review #{feedback.feedback_id}</h2>
          <p>Submitted by {feedback.participant_name}</p>
        </div>
        <div className="ph-actions">
          <Link to="/feedback" className="btn btn-secondary"><ArrowLeft size={14} /> Back</Link>
          {isAdmin && (
            <>
              <Link to={`/feedback/${feedback.feedback_id}/edit`} className="btn btn-primary">
                <Pencil size={14} /> Edit
              </Link>
              <button className="btn btn-danger" onClick={() => setConfirmOpen(true)}>
                <Trash2 size={14} /> Delete
              </button>
            </>
          )}
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <Card>
          {/* Hero */}
          <div
            style={{
              padding: "28px 24px",
              background:
                "radial-gradient(600px 200px at 0% 0%, rgba(124,92,255,0.18), transparent 60%), radial-gradient(600px 200px at 100% 100%, rgba(0,212,255,0.16), transparent 60%)",
              borderBottom: "1px solid var(--border-subtle)",
              display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap",
            }}
          >
            <div
              style={{
                width: 72, height: 72, borderRadius: 18,
                background: "linear-gradient(135deg, var(--accent-a), var(--accent-c))",
                color: "white", display: "grid", placeItems: "center",
                fontSize: 24, fontWeight: 700,
                boxShadow: "0 18px 36px -12px rgba(124,92,255,0.5)",
              }}
            >
              {initials(feedback.participant_name)}
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <div className="text-tiny muted" style={{ textTransform: "uppercase", letterSpacing: "0.08em" }}>
                {feedback.program_name}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{feedback.participant_name}</div>
              <div className="row" style={{ gap: 10, marginTop: 8 }}>
                <Stars value={feedback.rating} size={16} />
                <Pill tone={ratingTone(feedback.rating)}>{feedback.rating} / 5 · {ratingLabel(feedback.rating)}</Pill>
              </div>
            </div>
          </div>

          <CardBody>
            <div className="grid-3" style={{ gap: 16 }}>
              <DetailRow icon={User} label="Participant" value={feedback.participant_name} />
              <DetailRow icon={BookOpen} label="Program" value={feedback.program_name} />
              <DetailRow icon={Calendar} label="Submitted" value={new Date(feedback.submitted_at).toLocaleString()} />
            </div>

            <div style={{ marginTop: 22 }}>
              <div className="field-label" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <MessageSquare size={12} /> Comments
              </div>
              <div
                style={{
                  marginTop: 8,
                  padding: 16,
                  background: "var(--bg-muted)",
                  borderRadius: 12,
                  fontSize: 14,
                  lineHeight: 1.6,
                  color: feedback.comments ? "var(--text-primary)" : "var(--text-tertiary)",
                  fontStyle: feedback.comments ? "normal" : "italic",
                  whiteSpace: "pre-wrap",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                {feedback.comments || "No comments provided"}
              </div>
            </div>
          </CardBody>
        </Card>
      </motion.div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete this review?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleDelete}>Delete</Button>
          </>
        }
      >
        <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 13.5, lineHeight: 1.55 }}>
          You're about to permanently delete review <strong>#{feedback.feedback_id}</strong>. This action cannot be undone.
        </p>
      </Modal>
    </>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div>
      <div className="text-tiny muted" style={{ display: "inline-flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
        <Icon size={12} /> {label}
      </div>
      <div style={{ fontSize: 13.5, color: "var(--text-primary)", fontWeight: 500 }}>{value}</div>
    </div>
  );
}
