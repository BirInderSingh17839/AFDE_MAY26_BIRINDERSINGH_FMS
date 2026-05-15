import React from "react";
import { Link } from "react-router-dom";
import RatingStars from "./RatingStars";

const RATING_LABELS = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Very Good", 5: "Excellent" };

function formatDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleString();
}

function FeedbackTable({ feedback, onDelete }) {
  if (!feedback || feedback.length === 0) {
    return <div className="empty-state">No feedback records found.</div>;
  }

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Participant</th>
            <th>Program</th>
            <th>Rating</th>
            <th>Submitted</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {feedback.map((f) => (
            <tr key={f.feedback_id}>
              <td>#{f.feedback_id}</td>
              <td>{f.participant_name}</td>
              <td>{f.program_name}</td>
              <td>
                <RatingStars value={f.rating} />{" "}
                <small style={{ color: "#6b7280" }}>{RATING_LABELS[f.rating]}</small>
              </td>
              <td>{formatDate(f.submitted_at)}</td>
              <td>
                <Link className="btn btn-link" to={`/feedback/${f.feedback_id}`}>View</Link>
                <Link className="btn btn-link" to={`/feedback/${f.feedback_id}/edit`}>Edit</Link>
                {onDelete && (
                  <button
                    className="btn btn-link"
                    style={{ color: "#dc2626" }}
                    onClick={() => onDelete(f.feedback_id)}
                  >
                    Delete
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default FeedbackTable;
