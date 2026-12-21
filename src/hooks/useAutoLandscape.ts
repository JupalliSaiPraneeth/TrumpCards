"use client";

import { useEffect } from "react";

interface LockableScreenOrientation extends ScreenOrientation {
  lock?: (orientation: "landscape" | "portrait" | "any") => Promise<void>;
}

/**
 * Attempts to lock mobile/tablet devices into native landscape orientation only while
 * `active` is true (during the battle match), and unlocks back to natural portrait
 * on Home, Setup, and Game Over screens. Falls back gracefully on browsers that
 * restrict orientation locking, where CSS rotation handles landscape display.
 */
export function useAutoLandscape(active: boolean) {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const isMobileOrTablet =
      window.matchMedia("(max-width: 1023px)").matches ||
      window.matchMedia("(pointer: coarse)").matches;
    if (!isMobileOrTablet) return;

    const orientation = window.screen?.orientation as
      | LockableScreenOrientation
      | undefined;
    if (!orientation) return;

    if (!active) {
      try {
        orientation.unlock?.();
      } catch {
        // Ignore unsupported unlock
      }
      return;
    }

    const tryLock = () => {
      if (!orientation.lock) return;
      orientation.lock("landscape").catch(() => {
        // Browser disallows orientation lock outside fullscreen/PWA — CSS rotation covers it.
      });
    };

    tryLock();
    window.addEventListener("pointerdown", tryLock, { once: true, passive: true });
    return () => {
      window.removeEventListener("pointerdown", tryLock);
    };
  }, [active]);
}
