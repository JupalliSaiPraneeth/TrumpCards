"use client";

import { useEffect, useState } from "react";
import type { SiteTheme } from "@/types/game";

/** Reactively tracks document.documentElement.dataset.theme ("classic" | "mono"). */
export function useSiteTheme(): SiteTheme {
  const [theme, setTheme] = useState<SiteTheme>("classic");

  useEffect(() => {
    const sync = () => {
      const val = document.documentElement.dataset.theme;
      setTheme(val === "mono" ? "mono" : "classic");
    };

    const init = window.setTimeout(sync, 0);

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      window.clearTimeout(init);
      observer.disconnect();
    };
  }, []);

  return theme;
}
