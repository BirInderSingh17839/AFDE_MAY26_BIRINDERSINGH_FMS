import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Lightbulb } from "lucide-react";
import FeedbackForm from "../components/FeedbackForm";
import { feedbackService } from "../services/feedbackService";
import { useToast } from "../contexts/ToastContext";

function SubmitFeedback() {
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      const created = await feedbackService.create(payload);
      toast.success(`Feedback #${created.feedback_id} submitted successfully!`);
      navigate(`/feedback/${created.feedback_id}`);
    } catch (err) {
      const detail = err.response?.data?.detail || "Failed to submit feedback.";
      toast.error(typeof detail === "string" ? detail : "Validation failed. Check the form.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-text">
          <h2>Submit Feedback</h2>
          <p>Tell us about your experience — your input drives improvement.</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} /> Back
          </button>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Feedback Form</h3>
              <div className="card-header-subtitle">All fields marked with * are required</div>
            </div>
          </div>
          <div className="card-body">
            <FeedbackForm
              submitting={submitting}
              onSubmit={handleSubmit}
              onCancel={() => navigate(-1)}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>
              <Lightbulb size={16} /> Tips
            </h3>
          </div>
          <div className="card-body">
            <ul style={{ paddingLeft: 18, color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: 10, fontSize: 14 }}>
              <li>Be specific — mention what worked and what didn't.</li>
              <li>Constructive criticism is welcome; please stay respectful.</li>
              <li>Rating scale: 1 (Poor) · 2 (Fair) · 3 (Good) · 4 (Very Good) · 5 (Excellent).</li>
              <li>Your feedback can be edited later by an administrator if needed.</li>
            </ul>
            <div style={{
              marginTop: 16,
              padding: 12,
              borderRadius: 8,
              background: "var(--color-primary-light)",
              color: "var(--color-primary-dark)",
              fontSize: 13,
            }}>
              💡 Your feedback helps us improve future programs. Thank you!
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SubmitFeedback;
