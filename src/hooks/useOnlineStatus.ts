"use client";

import { useEffect, useState } from "react";

/**
 * Tracks browser internet connectivity reactively (SSR-safe).
 * Used to enable local/AI play offline while gating Online Rooms behind internet access.
 */
export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const sync = () => {
      setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    };

    const init = window.setTimeout(sync, 0);
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.clearTimeout(init);
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  return isOnline;
}
