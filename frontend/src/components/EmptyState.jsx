import React from "react";
import { Inbox } from "lucide-react";

function EmptyState({ icon: Icon = Inbox, title = "No data", message, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon size={28} />
      </div>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export default EmptyState;
