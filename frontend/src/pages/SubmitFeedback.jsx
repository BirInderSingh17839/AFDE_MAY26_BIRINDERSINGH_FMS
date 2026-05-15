import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import FeedbackForm from "../components/FeedbackForm";
import { feedbackService } from "../services/feedbackService";

function SubmitFeedback() {
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setMessage(null);
    try {
      const created = await feedbackService.create(payload);
      setMessage({ type: "success", text: `Feedback submitted (ID #${created.feedback_id}).` });
      setTimeout(() => navigate(`/feedback/${created.feedback_id}`), 800);
    } catch (err) {
      const detail = err.response?.data?.detail || "Failed to submit feedback.";
      setMessage({
        type: "error",
        text: typeof detail === "string" ? detail : JSON.stringify(detail),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Submit Feedback</h2>
      </div>

      {message && (
        <div className={`alert alert-${message.type}`}>{message.text}</div>
      )}

      <div className="card">
        <FeedbackForm submitting={submitting} onSubmit={handleSubmit} />
      </div>
    </div>
  );
}

export default SubmitFeedback;
