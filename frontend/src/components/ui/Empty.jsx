import React from "react";
import { Inbox } from "lucide-react";

export default function Empty({ icon: Icon = Inbox, title = "Nothing here yet", message, action }) {
  return (
    <div className="empty">
      <div
        style={{
          width: 56, height: 56, borderRadius: 14,
          display: "grid", placeItems: "center",
          background: "var(--bg-muted)",
          color: "var(--text-tertiary)",
          marginBottom: 8,
        }}
      >
        <Icon size={26} />
      </div>
      <h4>{title}</h4>
      {message && <p>{message}</p>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  );
}
