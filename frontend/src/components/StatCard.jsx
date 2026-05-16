import React from "react";

function StatCard({ icon: Icon, iconColor = "primary", label, value, meta }) {
  return (
    <div className="stat-card">
      {Icon && (
        <div className={`stat-card-icon ${iconColor}`}>
          <Icon size={22} />
        </div>
      )}
      <div className="stat-card-body">
        <div className="stat-card-label">{label}</div>
        <div className="stat-card-value">{value}</div>
        {meta && <div className="stat-card-meta">{meta}</div>}
      </div>
    </div>
  );
}

export default StatCard;
