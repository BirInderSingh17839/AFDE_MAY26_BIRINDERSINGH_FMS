import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PenSquare, Search, RefreshCw } from "lucide-react";

import FeedbackTable from "../components/FeedbackTable";
import ConfirmDialog from "../components/ConfirmDialog";
import Skeleton from "../components/Skeleton";
import { feedbackService } from "../services/feedbackService";
import { useToast } from "../contexts/ToastContext";

function FeedbackList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await feedbackService.getAll();
      setItems(data);
    } catch (err) {
      setError("Failed to load feedback. Is the backend running on port 8000?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const confirmDelete = async () => {
    if (!toDelete) return;
    const id = toDelete.feedback_id;
    try {
      await feedbackService.remove(id);
      setItems((prev) => prev.filter((f) => f.feedback_id !== id));
      toast.success(`Feedback #${id} deleted`);
    } catch {
      toast.error("Failed to delete feedback");
    } finally {
      setToDelete(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-text">
          <h2>All Feedback</h2>
          <p>{loading ? "Loading…" : `${items.length} record${items.length === 1 ? "" : "s"} in total`}</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-secondary" onClick={load} disabled={loading}>
            <RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh
          </button>
          <Link to="/search" className="btn btn-secondary">
            <Search size={16} /> Search
          </Link>
          <Link to="/submit" className="btn btn-primary">
            <PenSquare size={16} /> New Feedback
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Participant</th>
                  <th>Program</th>
                  <th>Rating</th>
                  <th>Submitted</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {[...Array(5)].map((_, i) => <Skeleton.TableRow key={i} cols={6} />)}
              </tbody>
            </table>
          </div>
        ) : (
          <FeedbackTable feedback={items} onDelete={setToDelete} />
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this feedback?"
        message={
          toDelete && (
            <>
              You are about to permanently delete feedback{" "}
              <strong>#{toDelete.feedback_id}</strong> from{" "}
              <strong>{toDelete.participant_name}</strong>.
              This action cannot be undone.
            </>
          )
        }
        destructive
        confirmText="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

export default FeedbackList;
