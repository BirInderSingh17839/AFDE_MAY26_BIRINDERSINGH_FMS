import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Compass, ArrowLeft } from "lucide-react";

import { Card } from "../components/ui/Card";

export default function NotFound() {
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
              background: "linear-gradient(135deg, rgba(124,92,255,0.18), rgba(0,212,255,0.12))",
              color: "var(--accent-a)",
              marginBottom: 8,
            }}
          >
            <Compass size={28} />
          </div>
          <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 22, letterSpacing: "-0.02em" }}>
            Page not found
          </h2>
          <p className="muted" style={{ margin: "4px 0 14px", fontSize: 13.5 }}>
            The route you followed doesn't exist or has moved.
          </p>
          <Link to="/" className="btn btn-primary">
            <ArrowLeft size={14} /> Go home
          </Link>
        </div>
      </Card>
    </motion.div>
  );
}
