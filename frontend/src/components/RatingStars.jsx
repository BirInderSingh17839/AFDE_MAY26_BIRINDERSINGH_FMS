import React from "react";
import { Star } from "lucide-react";

/**
 * Read-only star display.
 *  value: number (1-5, fractions allowed)
 *  size:  "sm" | "lg"
 */
function RatingStars({ value = 0, size = "sm" }) {
  const filled = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
  const cls = size === "lg" ? "rating-stars lg" : "rating-stars";
  return (
    <span className={cls} title={`${value} / 5`} aria-label={`Rating ${value} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={i < filled ? "filled" : "empty"}
          strokeWidth={1.5}
        />
      ))}
    </span>
  );
}

export default RatingStars;
