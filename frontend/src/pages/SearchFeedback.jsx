import React, { useState } from "react";
import FeedbackTable from "../components/FeedbackTable";
import { feedbackService } from "../services/feedbackService";

function SearchFeedback() {
  const [keyword, setKeyword] = useState("");
  const [rating, setRating] = useState("");
  const [programName, setProgramName] = useState("");
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const runSearch = async (e) => {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await feedbackService.search({
        keyword: keyword.trim() || undefined,
        rating: rating ? Number(rating) : undefined,
        programName: programName.trim() || undefined,
      });
      setResults(data);
      setSearched(true);
    } catch (err) {
      setError("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setKeyword("");
    setRating("");
    setProgramName("");
    setResults([]);
    setSearched(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete feedback #${id}?`)) return;
    try {
      await feedbackService.remove(id);
      setResults((prev) => prev.filter((f) => f.feedback_id !== id));
    } catch {
      setError("Failed to delete.");
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Search & Filter Feedback</h2>
      </div>

      <div className="card">
        <form className="filters-row" onSubmit={runSearch}>
          <div className="form-group">
            <label>Keyword</label>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search in name, program, comments…"
            />
          </div>
          <div className="form-group">
            <label>Rating</label>
            <select value={rating} onChange={(e) => setRating(e.target.value)}>
              <option value="">Any</option>
              <option value="1">1 — Poor</option>
              <option value="2">2 — Fair</option>
              <option value="3">3 — Good</option>
              <option value="4">4 — Very Good</option>
              <option value="5">5 — Excellent</option>
            </select>
          </div>
          <div className="form-group">
            <label>Program / Event</label>
            <input
              type="text"
              value={programName}
              onChange={(e) => setProgramName(e.target.value)}
              placeholder="e.g. React Workshop"
            />
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Searching…" : "Search"}
            </button>
            <button type="button" className="btn btn-secondary" onClick={clearFilters}>
              Clear
            </button>
          </div>
        </form>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {searched && (
        <div className="card">
          <h2>Results ({results.length})</h2>
          <FeedbackTable feedback={results} onDelete={handleDelete} />
        </div>
      )}
    </div>
  );
}

export default SearchFeedback;
