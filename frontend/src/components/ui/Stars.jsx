import React from "react";
import { Star } from "lucide-react";

/** Compact star rating display. `value` may be fractional. */
export default function Stars({ value = 0, size = 14 }) {
  const filled = Math.round(value);
  return (
    <span className="stars" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          className={i <= filled ? "" : "star-off"}
          fill={i <= filled ? "currentColor" : "transparent"}
        />
      ))}
    </span>
  );
}

export function ratingTone(rating) {
  if (rating >= 4) return "success";
  if (rating === 3) return "warning";
  return "danger";
}

export function ratingLabel(rating) {
  return ["—", "Poor", "Fair", "Good", "Very Good", "Excellent"][Math.round(rating)] || "—";
}
