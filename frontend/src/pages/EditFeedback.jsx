import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import FeedbackForm from "../components/FeedbackForm";
import { feedbackService } from "../services/feedbackService";

function EditFeedback() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await feedbackService.getById(id);
        setFeedback(data);
      } catch (err) {
        setMessage({ type: "error", text: "Failed to load feedback." });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setMessage(null);
    try {
      await feedbackService.update(id, payload);
      setMessage({ type: "success", text: "Feedback updated successfully." });
      setTimeout(() => navigate(`/feedback/${id}`), 700);
    } catch (err) {
      const detail = err.response?.data?.detail || "Failed to update feedback.";
      setMessage({
        type: "error",
        text: typeof detail === "string" ? detail : JSON.stringify(detail),
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Edit Feedback #{id}</h2>
        <Link to={`/feedback/${id}`} className="btn btn-secondary">Cancel</Link>
      </div>

      {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}

      {feedback && (
        <div className="card">
          <FeedbackForm
            initialValues={feedback}
            submitting={submitting}
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
          />
        </div>
      )}
    </div>
  );
}

export default EditFeedback;
