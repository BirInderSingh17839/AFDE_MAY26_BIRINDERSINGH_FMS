import React, { useCallback, useEffect, useRef, useState } from "react";
import { Search as SearchIcon, X, Filter, RefreshCw, SearchX } from "lucide-react";

import FeedbackTable from "../components/FeedbackTable";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import Skeleton from "../components/Skeleton";
import { feedbackService } from "../services/feedbackService";
import { useToast } from "../contexts/ToastContext";

const DEBOUNCE_MS = 350;

function SearchFeedback() {
  const [keyword, setKeyword] = useState("");
  const [rating, setRating] = useState(null);
  const [programName, setProgramName] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const toast = useToast();

  const timeoutRef = useRef(null);

  const runSearch = useCallback(async () => {
    // If no filter at all, don't query
    if (!keyword.trim() && !rating && !programName.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    try {
      const data = await feedbackService.search({
        keyword: keyword.trim() || undefined,
        rating: rating || undefined,
        programName: programName.trim() || undefined,
      });
      setResults(data);
      setSearched(true);
    } catch {
      toast.error("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [keyword, rating, programName, toast]);

  // Live search with debounce
  useEffect(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(runSearch, DEBOUNCE_MS);
    return () => clearTimeout(timeoutRef.current);
  }, [runSearch]);

  const clearAll = () => {
    setKeyword("");
    setRating(null);
    setProgramName("");
    setResults([]);
    setSearched(false);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    const id = toDelete.feedback_id;
    try {
      await feedbackService.remove(id);
      setResults((prev) => prev.filter((f) => f.feedback_id !== id));
      toast.success(`Feedback #${id} deleted`);
    } catch {
      toast.error("Failed to delete");
    } finally {
      setToDelete(null);
    }
  };

  const hasFilters = keyword.trim() || rating || programName.trim();

  return (
    <div>
      <div className="page-header">
        <div className="page-header-text">
          <h2>Search &amp; Filter</h2>
          <p>Find feedback by keyword, rating, or program/event name. Results update as you type.</p>
        </div>
        <div className="page-header-actions">
          {hasFilters && (
            <button className="btn btn-secondary" onClick={clearAll}>
              <X size={16} /> Clear all
            </button>
          )}
          <button className="btn btn-secondary" onClick={runSearch} disabled={loading}>
            <RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="filter-bar">
            <div className="form-group">
              <label htmlFor="keyword">Keyword</label>
              <div className="search-input-wrapper">
                <SearchIcon size={16} />
                <input
                  id="keyword"
                  type="text"
                  placeholder="Search in participant, program, comments…"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Rating</label>
              <div className="rating-chips">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`rating-chip ${rating === n ? "active" : ""}`}
                    onClick={() => setRating(rating === n ? null : n)}
                  >
                    {n} ★
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="program">Program / Event</label>
              <input
                id="program"
                type="text"
                placeholder="e.g. Workshop"
                value={programName}
                onChange={(e) => setProgramName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label style={{ visibility: "hidden" }}>Apply</label>
              <button className="btn btn-primary" onClick={runSearch} disabled={loading}>
                <Filter size={16} /> Apply
              </button>
            </div>
          </div>

          {hasFilters && (
            <div className="active-filters">
              <span className="text-muted" style={{ fontSize: 12 }}>Active filters:</span>
              {keyword && (
                <span className="active-filter-pill">
                  keyword: "{keyword}"
                  <button onClick={() => setKeyword("")} aria-label="Clear keyword">
                    <X size={14} />
                  </button>
                </span>
              )}
              {rating && (
                <span className="active-filter-pill">
                  rating: {rating} ★
                  <button onClick={() => setRating(null)} aria-label="Clear rating">
                    <X size={14} />
                  </button>
                </span>
              )}
              {programName && (
                <span className="active-filter-pill">
                  program: "{programName}"
                  <button onClick={() => setProgramName("")} aria-label="Clear program">
                    <X size={14} />
                  </button>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="card" style={{ marginTop: "var(--space-4)" }}>
        <div className="card-header">
          <div>
            <h3>Results</h3>
            <div className="card-header-subtitle">
              {loading
                ? "Searching…"
                : searched
                ? `${results.length} match${results.length === 1 ? "" : "es"} found`
                : "Enter a filter above to start searching"}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="card-body">
            <Skeleton height={20} width="40%" style={{ marginBottom: 12 }} />
            <Skeleton height={20} width="80%" style={{ marginBottom: 8 }} />
            <Skeleton height={20} width="70%" style={{ marginBottom: 8 }} />
            <Skeleton height={20} width="65%" />
          </div>
        ) : !searched ? (
          <EmptyState
            icon={SearchIcon}
            title="Start searching"
            message="Try a keyword, pick a rating, or type a program name. Results appear instantly."
          />
        ) : results.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No matches"
            message="Try a different keyword or remove some filters."
            action={
              <button className="btn btn-secondary" onClick={clearAll}>
                Clear filters
              </button>
            }
          />
        ) : (
          <FeedbackTable feedback={results} onDelete={setToDelete} />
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

export default SearchFeedback;
