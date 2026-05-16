import React, { useState } from "react";
import { Star } from "lucide-react";

const LABELS = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Very Good", 5: "Excellent" };

/**
 * Interactive star input.
 * Props:
 *   value     number 1-5
 *   onChange  (n) => void
 */
function StarRatingInput({ value = 0, onChange }) {
  const [hover, setHover] = useState(0);
  const display = hover || value;

  return (
    <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap" }}>
      <div className="star-input" onMouseLeave={() => setHover(0)} role="radiogroup">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange?.(n)}
            onMouseEnter={() => setHover(n)}
            className={n <= display ? "filled" : "empty"}
            aria-label={`Rate ${n} of 5 — ${LABELS[n]}`}
            aria-checked={value === n}
            role="radio"
          >
            <Star strokeWidth={1.5} />
          </button>
        ))}
      </div>
      <span className="star-label">
        {display ? (
          <>
            <strong>{display}</strong> — {LABELS[display]}
          </>
        ) : (
          <span className="text-muted">Click a star to rate</span>
        )}
      </span>
    </div>
  );
}

export default StarRatingInput;
