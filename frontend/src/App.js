import React, { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ToastProvider } from "./contexts/ToastContext";

import AppLayout from "./components/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Skeleton from "./components/ui/Skeleton";
import { Card } from "./components/ui/Card";

// Eager: tiny and on the critical path.
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import Forbidden from "./pages/Forbidden";
import NotFound from "./pages/NotFound";

// Lazy: every "data heavy" route lives in its own bundle so the shell paints
// before recharts / framer-motion / page-specific logic ever loads.
const Dashboard           = lazy(() => import("./pages/Dashboard"));
const FeedbackList        = lazy(() => import("./pages/FeedbackList"));
const FeedbackDetails     = lazy(() => import("./pages/FeedbackDetails"));
const EditFeedback        = lazy(() => import("./pages/EditFeedback"));
const SubmitFeedback      = lazy(() => import("./pages/SubmitFeedback"));
const SearchFeedback      = lazy(() => import("./pages/SearchFeedback"));
const AnalyticsDashboard  = lazy(() => import("./pages/AnalyticsDashboard"));
const ETLUpload           = lazy(() => import("./pages/ETLUpload"));
const ETLAnalytics        = lazy(() => import("./pages/ETLAnalytics"));

import "./App.css";

/** Send admins to the Dashboard, users straight to the review viewer. */
function HomeRedirect() {
  const { isAdmin } = useAuth();
  return <Navigate to={isAdmin ? "/dashboard" : "/feedback"} replace />;
}

/** Lightweight fallback shown while a lazy route bundle is downloading. */
function RouteFallback() {
  return (
    <div className="stack">
      <div className="ph"><div><Skeleton height={20} width={180} /><div style={{ height: 6 }} /><Skeleton height={12} width={260} /></div></div>
      <div className="stat-grid">
        {[1, 2, 3, 4].map((i) => <Skeleton.CardSkel key={i} />)}
      </div>
      <Card><div className="card-pad"><Skeleton height={260} radius={12} /></div></Card>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            {/* Authenticated shell */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<HomeRedirect />} />

                {/* Shared (admin + user) — wrapped in Suspense */}
                <Route
                  path="/feedback"
                  element={<Suspense fallback={<RouteFallback />}><FeedbackList /></Suspense>}
                />
                <Route
                  path="/feedback/:id"
                  element={<Suspense fallback={<RouteFallback />}><FeedbackDetails /></Suspense>}
                />
                <Route
                  path="/search"
                  element={<Suspense fallback={<RouteFallback />}><SearchFeedback /></Suspense>}
                />
                <Route
                  path="/analytics"
                  element={<Suspense fallback={<RouteFallback />}><AnalyticsDashboard /></Suspense>}
                />
                <Route path="/403" element={<Forbidden />} />

                {/* Admin-only */}
                <Route element={<ProtectedRoute requireRole="admin" />}>
                  <Route
                    path="/dashboard"
                    element={<Suspense fallback={<RouteFallback />}><Dashboard /></Suspense>}
                  />
                  <Route
                    path="/submit"
                    element={<Suspense fallback={<RouteFallback />}><SubmitFeedback /></Suspense>}
                  />
                  <Route
                    path="/feedback/:id/edit"
                    element={<Suspense fallback={<RouteFallback />}><EditFeedback /></Suspense>}
                  />
                  <Route
                    path="/etl/upload"
                    element={<Suspense fallback={<RouteFallback />}><ETLUpload /></Suspense>}
                  />
                  <Route
                    path="/etl/analytics"
                    element={<Suspense fallback={<RouteFallback />}><ETLAnalytics /></Suspense>}
                  />
                </Route>
              </Route>
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
