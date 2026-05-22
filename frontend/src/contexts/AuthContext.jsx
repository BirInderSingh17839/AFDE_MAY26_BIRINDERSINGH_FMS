/**
 * AuthContext — JWT auth + session-timeout management.
 *
 * - Persists token + user in localStorage.
 * - Decodes the JWT `exp` claim and schedules an automatic logout when it lapses.
 * - Attaches Bearer token to every axios request and auto-logs-out on 401.
 */

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import api from "../api";
import { cacheInvalidate } from "../services/cache";

const STORAGE_TOKEN = "fms_auth_token";
const STORAGE_USER  = "fms_auth_user";

const AuthContext = createContext(null);

/** Decode a JWT payload without verifying its signature. */
function decodeJwt(token) {
  try {
    const part = token.split(".")[1];
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(decodeURIComponent(escape(json)));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_TOKEN));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(STORAGE_USER);
    try { return raw ? JSON.parse(raw) : null; } catch { return null; }
  });
  const [loading, setLoading] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null); // ms epoch
  const [sessionExpired, setSessionExpired] = useState(false);
  const timerRef = useRef(null);

  // -- Persist ----------------------------------------------------------
  useEffect(() => {
    if (token) localStorage.setItem(STORAGE_TOKEN, token);
    else localStorage.removeItem(STORAGE_TOKEN);
  }, [token]);
  useEffect(() => {
    if (user) localStorage.setItem(STORAGE_USER, JSON.stringify(user));
    else localStorage.removeItem(STORAGE_USER);
  }, [user]);

  // -- Decode expiry whenever token changes ------------------------------
  useEffect(() => {
    if (!token) { setExpiresAt(null); return; }
    const payload = decodeJwt(token);
    if (payload?.exp) setExpiresAt(payload.exp * 1000);
    else setExpiresAt(null);
  }, [token]);

  // -- Auto-logout when token expires ------------------------------------
  useEffect(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    if (!token || !expiresAt) return;
    const msLeft = expiresAt - Date.now();
    if (msLeft <= 0) {
      // Already expired
      setToken(null); setUser(null); setSessionExpired(true);
      return;
    }
    timerRef.current = setTimeout(() => {
      setToken(null); setUser(null); setSessionExpired(true);
    }, msLeft);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [token, expiresAt]);

  // -- Axios interceptors ------------------------------------------------
  useEffect(() => {
    const reqId = api.interceptors.request.use((config) => {
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
    const resId = api.interceptors.response.use(
      (r) => r,
      (err) => {
        const url = err?.config?.url || "";
        if (err?.response?.status === 401 && !url.includes("/auth/login")) {
          setToken(null); setUser(null); setSessionExpired(true);
        }
        return Promise.reject(err);
      }
    );
    return () => {
      api.interceptors.request.eject(reqId);
      api.interceptors.response.eject(resId);
    };
  }, [token]);

  // -- API ---------------------------------------------------------------
  const login = useCallback(async (email, password) => {
    setLoading(true);
    setSessionExpired(false);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      setToken(data.access_token);
      setUser(data.user);
      return data.user;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback((opts = {}) => {
    setToken(null);
    setUser(null);
    // Drop any data the previous user may have cached.
    cacheInvalidate();
    if (!opts.silent) setSessionExpired(false);
  }, []);

  const clearSessionExpired = useCallback(() => setSessionExpired(false), []);

  const value = {
    user,
    token,
    loading,
    expiresAt,
    sessionExpired,
    clearSessionExpired,
    isAuthenticated: !!token && !!user,
    isAdmin: user?.role === "admin",
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
