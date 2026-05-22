/**
 * Wrap routes that require authentication / a particular role.
 *
 * Usage:
 *   <Route element={<ProtectedRoute />}>
 *     <Route path="/feedback" element={<FeedbackList />} />
 *   </Route>
 *
 *   <Route element={<ProtectedRoute requireRole="admin" />}>
 *     <Route path="/etl/upload" element={<ETLUpload />} />
 *   </Route>
 *
 * Behaviour:
 *   - Not logged in              -> redirect to /login, remembering the intended path
 *   - Logged in but wrong role   -> redirect to /403 (Forbidden) page
 *   - Otherwise                  -> render <Outlet />
 */

import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

function ProtectedRoute({ requireRole }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  if (requireRole && user?.role !== requireRole) {
    return <Navigate to="/403" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
