import React from "react";
import { Loader2 } from "lucide-react";

/**
 * Button — variants: primary | secondary | ghost | danger
 * Sizes: sm | md | lg
 */
export default function Button({
  as: Component = "button",
  variant = "secondary",
  size = "md",
  loading,
  disabled,
  className = "",
  children,
  ...rest
}) {
  const cls = [
    "btn",
    `btn-${variant}`,
    size === "sm" ? "btn-sm" : size === "lg" ? "btn-lg" : "",
    className,
  ].filter(Boolean).join(" ");

  return (
    <Component
      className={cls}
      disabled={Component === "button" ? (disabled || loading) : undefined}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <Loader2 size={14} className="spinner-svg" style={{ animation: "spin 0.7s linear infinite" }} />}
      {children}
    </Component>
  );
}
