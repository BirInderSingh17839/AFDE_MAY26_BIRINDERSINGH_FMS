import React, { useState, useEffect } from "react";

const initialState = {
  participant_name: "",
  program_name: "",
  rating: 5,
  comments: "",
};

/**
 * Reusable feedback form used by Submit and Edit pages.
 */
function FeedbackForm({ initialValues, submitting, onSubmit, submitLabel = "Submit Feedback" }) {
  const [form, setForm] = useState(initialState);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialValues) {
      setForm({
        participant_name: initialValues.participant_name || "",
        program_name: initialValues.program_name || "",
        rating: initialValues.rating || 5,
        comments: initialValues.comments || "",
      });
    }
  }, [initialValues]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: name === "rating" ? Number(value) : value }));
  };

  const validate = () => {
    const e = {};
    if (!form.participant_name.trim()) e.participant_name = "Participant name is required";
    if (!form.program_name.trim()) e.program_name = "Program / Training / Event name is required";
    if (!form.rating || form.rating < 1 || form.rating > 5) e.rating = "Rating must be 1-5";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    onSubmit({
      ...form,
      participant_name: form.participant_name.trim(),
      program_name: form.program_name.trim(),
      comments: form.comments.trim() || null,
    });
  };

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      <div className="form-group">
        <label htmlFor="participant_name">Participant Name *</label>
        <input
          id="participant_name"
          name="participant_name"
          type="text"
          value={form.participant_name}
          onChange={handleChange}
          placeholder="e.g. Rahul Sharma"
        />
        {errors.participant_name && <span className="error">{errors.participant_name}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="program_name">Training / Event / Product Name *</label>
        <input
          id="program_name"
          name="program_name"
          type="text"
          value={form.program_name}
          onChange={handleChange}
          placeholder="e.g. Full Stack Development Workshop"
        />
        {errors.program_name && <span className="error">{errors.program_name}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="rating">Rating *</label>
        <select id="rating" name="rating" value={form.rating} onChange={handleChange}>
          <option value={1}>1 — Poor</option>
          <option value={2}>2 — Fair</option>
          <option value={3}>3 — Good</option>
          <option value={4}>4 — Very Good</option>
          <option value={5}>5 — Excellent</option>
        </select>
        {errors.rating && <span className="error">{errors.rating}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="comments">Feedback Comments</label>
        <textarea
          id="comments"
          name="comments"
          rows={5}
          value={form.comments}
          onChange={handleChange}
          placeholder="Share your thoughts, what worked well, what could improve..."
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

export default FeedbackForm;
