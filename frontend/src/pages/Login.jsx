import React, { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, EyeOff, AlertTriangle, ArrowRight, Sparkles, Lock, AtSign } from "lucide-react";

import { useAuth } from "../contexts/AuthContext";
import { Input } from "../components/ui/Input";
import Button from "../components/ui/Button";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, isAdmin, loading, sessionExpired, clearSessionExpired } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState(null);

  // Restore "session expired" notice once.
  useEffect(() => {
    if (sessionExpired) {
      setError("Your session expired. Please sign in again.");
      clearSessionExpired();
    }
  }, [sessionExpired, clearSessionExpired]);

  if (isAuthenticated) {
    const destination = location.state?.from || (isAdmin ? "/dashboard" : "/feedback");
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    try {
      const u = await login(email.trim(), password);
      const redirectTo = location.state?.from || (u.role === "admin" ? "/dashboard" : "/feedback");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      // Never leak server internals; show a friendly message for 401s
      const status = err?.response?.status;
      if (status === 401) setError("Invalid email or password. Please try again.");
      else if (status === 422) setError("Please enter a valid email and password.");
      else setError("We couldn't sign you in. Please try again in a moment.");
    }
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
          <Sparkles size={26} />
        </div>
        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-sub">Sign in to your Feedback Management workspace</p>

        <form onSubmit={handleSubmit} noValidate className="stack" style={{ gap: 14 }}>
          {error && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                display: "flex", gap: 8, alignItems: "flex-start",
                padding: "10px 12px",
                background: "rgba(239,68,68,0.08)",
                border: "1px solid rgba(239,68,68,0.25)",
                color: "var(--danger)",
                borderRadius: 10,
                fontSize: 13,
              }}
            >
              <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </motion.div>
          )}

          <Input
            id="login-email"
            label="Email"
            type="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            disabled={loading}
            required
          />

          <div className="field">
            <label className="field-label" htmlFor="login-pwd">Password</label>
            <div className="input-wrap">
              <input
                id="login-pwd"
                className="input"
                type={showPwd ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={loading}
                required
              />
              <button
                type="button"
                className="input-suffix"
                aria-label={showPwd ? "Hide password" : "Show password"}
                onClick={() => setShowPwd((s) => !s)}
                tabIndex={-1}
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="row between" style={{ marginTop: 2 }}>
              <span className="field-hint">Use the credentials provided by your administrator.</span>
              <Link to="/forgot-password" className="text-tiny" style={{ color: "var(--accent-a)", fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>
          </div>

          <Button type="submit" variant="primary" size="lg" loading={loading} disabled={loading}>
            {loading ? "Signing in…" : (<>Sign in <ArrowRight size={15} /></>)}
          </Button>
        </form>

        <div
          style={{
            marginTop: 18,
            padding: "10px 12px",
            borderRadius: 10,
            background: "var(--bg-muted)",
            border: "1px solid var(--border-subtle)",
            display: "flex", alignItems: "center", gap: 8,
            color: "var(--text-tertiary)",
            fontSize: 11.5,
          }}
        >
          <Lock size={13} />
          Connections to this workspace are encrypted.
        </div>
      </motion.div>

      <div style={{ position: "absolute", bottom: 14, left: 0, right: 0 }} className="footer-mini">
        Feedback Management System · v3.0
      </div>
    </div>
  );
}

export default Login;
