"use client";

import { useEffect } from "react";

export function RegisterWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch((error: unknown) => {
      console.warn("CarCare service worker registration failed", error);
    });
  }, []);

  return null;
}
