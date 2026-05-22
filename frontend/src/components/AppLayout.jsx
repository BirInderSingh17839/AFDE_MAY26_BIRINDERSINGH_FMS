import React, { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { motion } from "framer-motion";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

/**
 * App shell — sidebar + topbar + content.
 *
 * Note: a route transition used to wrap the Outlet in <AnimatePresence
 * mode="wait">, which forced React to fully unmount the previous tree before
 * mounting the next one — that compounded badly with lazy/Suspense and made
 * navigation feel laggy. A simple opacity/translate fade-in keyed off the
 * pathname is fast, predictable, and good enough.
 */
export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="shell-main">
        <Topbar onOpenSidebar={() => setSidebarOpen(true)} />
        <main className="shell-content">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
