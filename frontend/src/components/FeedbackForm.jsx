import React, { useState, useEffect } from "react";
import { User, BookOpen, MessageSquare, AlertCircle } from "lucide-react";
import StarRatingInput from "./StarRatingInput";

const initialState = {
  participant_name: "",
  program_name: "",
  rating: 0,
  comments: "",
};

const COMMENT_MAX = 2000;

function FeedbackForm({
  initialValues,
  submitting,
  onSubmit,
  onCancel,
  submitLabel = "Submit Feedback",
}) {
  const [form, setForm] = useState(initialState);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialValues) {
      setForm({
        participant_name: initialValues.participant_name || "",
        program_name: initialValues.program_name || "",
        rating: initialValues.rating || 0,
        comments: initialValues.comments || "",
      });
    }
  }, [initialValues]);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.participant_name.trim()) e.participant_name = "Participant name is required";
    else if (form.participant_name.trim().length < 2)
      e.participant_name = "Name must be at least 2 characters";
    if (!form.program_name.trim()) e.program_name = "Program / Event name is required";
    if (!form.rating || form.rating < 1 || form.rating > 5)
      e.rating = "Please select a rating from 1 to 5";
    if (form.comments && form.comments.length > COMMENT_MAX)
      e.comments = `Comments must be at most ${COMMENT_MAX} characters`;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    onSubmit({
      participant_name: form.participant_name.trim(),
      program_name: form.program_name.trim(),
      rating: form.rating,
      comments: form.comments.trim() || null,
    });
  };

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      <div className="form-grid cols-2">
        <div className="form-group">
          <label htmlFor="participant_name">
            <User size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
            Participant Name <span className="required">*</span>
          </label>
          <input
            id="participant_name"
            type="text"
            className={errors.participant_name ? "has-error" : ""}
            value={form.participant_name}
            onChange={(e) => setField("participant_name", e.target.value)}
            placeholder="e.g. Rahul Sharma"
            maxLength={150}
          />
          {errors.participant_name ? (
            <span className="error-text">
              <AlertCircle size={12} /> {errors.participant_name}
            </span>
          ) : (
            <span className="help-text">The person submitting this feedback</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="program_name">
            <BookOpen size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
            Training / Event / Product <span className="required">*</span>
          </label>
          <input
            id="program_name"
            type="text"
            className={errors.program_name ? "has-error" : ""}
            value={form.program_name}
            onChange={(e) => setField("program_name", e.target.value)}
            placeholder="e.g. Full Stack Development Workshop"
            maxLength={200}
          />
          {errors.program_name ? (
            <span className="error-text">
              <AlertCircle size={12} /> {errors.program_name}
            </span>
          ) : (
            <span className="help-text">What is the feedback about?</span>
          )}
        </div>
      </div>

      <div className="form-group">
        <label>
          Rating <span className="required">*</span>
        </label>
        <StarRatingInput value={form.rating} onChange={(n) => setField("rating", n)} />
        {errors.rating && (
          <span className="error-text">
            <AlertCircle size={12} /> {errors.rating}
          </span>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="comments">
          <MessageSquare size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
          Comments
        </label>
        <textarea
          id="comments"
          rows={5}
          className={errors.comments ? "has-error" : ""}
          value={form.comments}
          onChange={(e) => setField("comments", e.target.value)}
          placeholder="Share your thoughts — what worked well, what could improve, suggestions…"
          maxLength={COMMENT_MAX}
        />
        <div className="char-count">
          {form.comments.length} / {COMMENT_MAX}
        </div>
        {errors.comments && (
          <span className="error-text">
            <AlertCircle size={12} /> {errors.comments}
          </span>
        )}
      </div>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

export default FeedbackForm;
