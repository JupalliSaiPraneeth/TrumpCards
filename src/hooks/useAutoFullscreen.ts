"use client";

import { useEffect } from "react";

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

function isFullscreenActive(): boolean {
  const doc = document as FullscreenDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

/**
 * Automatically enters native fullscreen on mobile & tablet devices.
 * Attempts on initial load and guarantees activation on the user's first tap/click
 * (since browsers require a user gesture for the Fullscreen API).
 */
export function useAutoFullscreen() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const isMobileOrTablet =
      window.matchMedia("(max-width: 1023px)").matches ||
      window.matchMedia("(pointer: coarse)").matches;
    if (!isMobileOrTablet) return;

    const el = document.documentElement as FullscreenElement;
    const canRequest = Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
    if (!canRequest) return;

    let enteredOnce = false;

    const request = async () => {
      if (isFullscreenActive() || enteredOnce) return;
      try {
        if (el.requestFullscreen) {
          await el.requestFullscreen({ navigationUI: "hide" });
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        }
        enteredOnce = true;
        cleanup();
      } catch {
        // Browser requires an active user gesture — wait for next tap/click
      }
    };

    const cleanup = () => {
      window.removeEventListener("click", request);
      window.removeEventListener("touchend", request);
      window.removeEventListener("pointerdown", request);
    };

    // Immediate attempt (succeeds in some embedded webviews / already-trusted contexts)
    void request();

    // Guaranteed attempt on the very first user gesture
    window.addEventListener("click", request, { passive: true });
    window.addEventListener("touchend", request, { passive: true });
    window.addEventListener("pointerdown", request, { passive: true });

    return cleanup;
  }, []);
}
