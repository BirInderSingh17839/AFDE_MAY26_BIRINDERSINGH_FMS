import React from "react";

export function Card({ children, glass = false, className = "", ...rest }) {
  return (
    <div className={`${glass ? "glass" : "card"} ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, right }) {
  return (
    <div className="card-header">
      <div>
        {title && <h3>{title}</h3>}
        {subtitle && <div className="card-header-sub">{subtitle}</div>}
      </div>
      {right && <div className="row">{right}</div>}
    </div>
  );
}

export function CardBody({ children, padded = true, className = "" }) {
  return <div className={`${padded ? "card-body" : "card-flush"} ${className}`}>{children}</div>;
}
