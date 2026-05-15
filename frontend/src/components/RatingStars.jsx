import React from "react";

/**
 * Read-only rating stars display.
 * @param {number} value - 1 to 5
 */
function RatingStars({ value = 0 }) {
  const filled = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <span className="rating-stars" title={`${value} / 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} className={i < filled ? "" : "empty"}>
          {i < filled ? "★" : "☆"}
        </span>
      ))}
    </span>
  );
}

export default RatingStars;
