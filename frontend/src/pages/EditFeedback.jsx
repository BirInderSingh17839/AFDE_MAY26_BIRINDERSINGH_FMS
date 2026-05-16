import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import FeedbackForm from "../components/FeedbackForm";
import { feedbackService } from "../services/feedbackService";
import Skeleton from "../components/Skeleton";
import { useToast } from "../contexts/ToastContext";

function EditFeedback() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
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

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      await feedbackService.update(id, payload);
      toast.success("Feedback updated successfully");
      navigate(`/feedback/${id}`);
    } catch (err) {
      const detail = err.response?.data?.detail || "Failed to update feedback.";
      toast.error(typeof detail === "string" ? detail : "Update failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-text">
          <h2>Edit Feedback #{id}</h2>
          <p>Update participant details, rating, or comments.</p>
        </div>
        <div className="page-header-actions">
          <Link to={`/feedback/${id}`} className="btn btn-secondary">
            <ArrowLeft size={16} /> Cancel
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h3>Edit Form</h3>
        </div>
        <div className="card-body">
          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <Skeleton height={40} />
              <Skeleton height={40} />
              <Skeleton height={40} />
              <Skeleton height={100} />
            </div>
          ) : feedback ? (
            <FeedbackForm
              initialValues={feedback}
              submitting={submitting}
              onSubmit={handleSubmit}
              onCancel={() => navigate(`/feedback/${id}`)}
              submitLabel="Save Changes"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default EditFeedback;
