import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import FeedbackTable from "../components/FeedbackTable";
import { feedbackService } from "../services/feedbackService";

function FeedbackList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await feedbackService.getAll();
      setItems(data);
    } catch (err) {
      setError("Failed to load feedback. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete feedback #${id}? This cannot be undone.`)) return;
    try {
      await feedbackService.remove(id);
      setMessage({ type: "success", text: `Feedback #${id} deleted.` });
      setItems((prev) => prev.filter((f) => f.feedback_id !== id));
    } catch (err) {
      setMessage({ type: "error", text: "Failed to delete feedback." });
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>All Feedback ({items.length})</h2>
        <Link to="/submit" className="btn btn-primary">+ Submit Feedback</Link>
      </div>

      {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <div className="loading">Loading feedback…</div>
        ) : (
          <FeedbackTable feedback={items} onDelete={handleDelete} />
        )}
      </div>
    </div>
  );
}

export default FeedbackList;
