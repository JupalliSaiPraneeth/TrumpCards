"use client";

import { useEffect } from "react";
import { ALL_CARD_IMAGE_URLS } from "@/data/characters";

/**
 * Registers the offline Service Worker in production so Single Player vs AI
 * and Local Pass-and-Play work completely without internet after the first visit.
 * Online Rooms (/api/*) are never cached and always require live internet.
 */
export function OfflineSupport() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }

    let cancelled = false;
    let warmTimer: number | null = null;

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => {
        if (cancelled || !navigator.onLine) return;

        // Gently warm all 84 optimized portraits in small idle batches for full offline play.
        warmTimer = window.setTimeout(() => {
          const worker =
            navigator.serviceWorker.controller ?? registration.active;
          if (!worker || cancelled || !navigator.onLine) return;
          worker.postMessage({
            type: "CACHE_CARDS",
            urls: ALL_CARD_IMAGE_URLS,
          });
        }, 2500);
      })
      .catch(() => {
        // Ignore registration errors in restricted webviews
      });

    return () => {
      cancelled = true;
      if (warmTimer !== null) window.clearTimeout(warmTimer);
    };
  }, []);

  return null;
}
