import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { feedbackService } from "../services/feedbackService";
import RatingStars from "../components/RatingStars";

const RATING_LABELS = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Very Good", 5: "Excellent" };

function FeedbackDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
    if (!window.confirm(`Delete feedback #${id}?`)) return;
    try {
      await feedbackService.remove(id);
      navigate("/feedback");
    } catch (err) {
      setError("Failed to delete feedback.");
    }
  };

  if (loading) return <div className="loading">Loading…</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Feedback #{feedback.feedback_id}</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <Link to="/feedback" className="btn btn-secondary">← Back</Link>
          <Link to={`/feedback/${feedback.feedback_id}/edit`} className="btn btn-primary">Edit</Link>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>

      <div className="card">
        <div style={{ display: "grid", gap: 16 }}>
          <DetailRow label="Participant Name" value={feedback.participant_name} />
          <DetailRow label="Program / Training / Event" value={feedback.program_name} />
          <DetailRow
            label="Rating"
            value={
              <span>
                <RatingStars value={feedback.rating} /> &nbsp;
                <strong>{feedback.rating}</strong>{" "}
                <span style={{ color: "#6b7280" }}>— {RATING_LABELS[feedback.rating]}</span>
              </span>
            }
          />
          <DetailRow
            label="Comments"
            value={feedback.comments || <em style={{ color: "#9ca3af" }}>No comments provided</em>}
          />
          <DetailRow label="Submitted At" value={new Date(feedback.submitted_at).toLocaleString()} />
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5, color: "#6b7280", marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ fontSize: 15, color: "#111827" }}>{value}</div>
    </div>
  );
}

export default FeedbackDetails;
