"use client";

import { useEffect } from "react";

/**
 * Registers public/sw.js, which keeps pages saved on the phone so the
 * home-screen app opens instantly. Production only: in development it
 * would serve stale pages while editing.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {});
  }, []);
  return null;
}
