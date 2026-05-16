import React from "react";

/**
 * Variant-based badge.
 * variants: primary | success | warning | danger | info | muted
 */
function Badge({ children, variant = "muted", icon: Icon }) {
  return (
    <span className={`badge badge-${variant}`}>
      {Icon && <Icon size={12} />}
      {children}
    </span>
  );
}

export const ratingVariant = (r) => {
  if (r >= 4) return "success";
  if (r === 3) return "warning";
  return "danger";
};

export const ratingLabel = (r) => {
  return ({ 1: "Poor", 2: "Fair", 3: "Good", 4: "Very Good", 5: "Excellent" })[r] || "—";
};

export default Badge;
