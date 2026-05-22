import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, MailCheck, KeyRound } from "lucide-react";

import { Input } from "../components/ui/Input";
import Button from "../components/ui/Button";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    // Frontend stub — in production this would POST to a backend reset endpoint.
    // We intentionally always show "if an account exists" to avoid email enumeration.
    setSent(true);
  };

  return (
    <div className="auth-page">
      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="auth-logo">
          {sent ? <MailCheck size={26} /> : <KeyRound size={26} />}
        </div>

        {!sent ? (
          <>
            <h1 className="auth-title">Reset your password</h1>
            <p className="auth-sub">
              Enter your work email and we'll send password-reset instructions.
            </p>

            <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
              <Input
                id="forgot-email"
                label="Email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Button type="submit" variant="primary" size="lg" disabled={!email}>
                Send reset link
              </Button>
            </form>
          </>
        ) : (
          <>
            <h1 className="auth-title">Check your inbox</h1>
            <p className="auth-sub">
              If an account exists for <strong>{email || "that email"}</strong>, a password reset
              link is on its way. The link expires in 30&nbsp;minutes.
            </p>
          </>
        )}

        <div style={{ marginTop: 22, textAlign: "center" }}>
          <Link to="/login" className="row" style={{ display: "inline-flex", color: "var(--text-secondary)", fontSize: 12.5, fontWeight: 600 }}>
            <ArrowLeft size={14} /> Back to sign in
          </Link>
        </div>
      </motion.div>
      <div style={{ position: "absolute", bottom: 14, left: 0, right: 0 }} className="footer-mini">
        Feedback Management System · v3.0
      </div>
    </div>
  );
}

export default ForgotPassword;
