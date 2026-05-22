import React from "react";

/**
 * Pill — small status / category indicator
 * tone: default | success | warning | danger | info | brand
 */
export default function Pill({ tone = "default", dot = false, live = false, children, className = "" }) {
  const toneCls = tone === "default" ? "" : tone;
  return (
    <span className={`pill ${toneCls} ${className}`}>
      {dot && <span className={`pill-dot ${live ? "live" : ""}`} />}
      {children}
    </span>
  );
}
