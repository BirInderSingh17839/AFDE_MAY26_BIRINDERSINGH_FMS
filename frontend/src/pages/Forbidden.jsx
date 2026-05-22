import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ShieldAlert, ArrowLeft } from "lucide-react";

import { useAuth } from "../contexts/AuthContext";
import { Card } from "../components/ui/Card";

export default function Forbidden() {
  const { user } = useAuth();
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      style={{ display: "grid", placeItems: "center", minHeight: "60vh" }}
    >
      <Card style={{ maxWidth: 460, textAlign: "center" }}>
        <div className="card-pad" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          <div
            style={{
              width: 64, height: 64, borderRadius: 18,
              display: "grid", placeItems: "center",
              background: "rgba(239,68,68,0.10)", color: "var(--danger)",
              boxShadow: "0 16px 32px -12px rgba(239,68,68,0.4)",
              marginBottom: 8,
            }}
          >
            <ShieldAlert size={28} />
          </div>
          <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 22, letterSpacing: "-0.02em" }}>
            403 · Access denied
          </h2>
          <p className="muted" style={{ margin: "4px 0 14px", fontSize: 13.5, lineHeight: 1.5 }}>
            You don't have permission to view this page.
            {user?.role === "user" && " This area is restricted to administrators."}
          </p>
          <Link to="/feedback" className="btn btn-primary">
            <ArrowLeft size={14} /> Back to reviews
          </Link>
        </div>
      </Card>
    </motion.div>
  );
}
