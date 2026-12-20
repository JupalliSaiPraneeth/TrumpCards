"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Smartphone } from "lucide-react";
import { useSiteTheme } from "@/hooks/useSiteTheme";

/**
 * Full-screen overlay shown ONLY on mobile/tablet portrait viewports (< 1024px & portrait).
 * Automatically hides when the user rotates horizontally into landscape mode,
 * and includes a subtle "Preview Anyway" button for portrait previewing (e.g. DevTools).
 */
export function RotateDeviceOverlay() {
  const isDark = useSiteTheme() === "mono";
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Rotate your device horizontally to play"
      className={`hidden [@media(orientation:portrait)_and_(max-width:1023px)]:flex fixed inset-0 z-[150] w-dvw h-dvh flex-col items-center justify-center px-8 text-center backdrop-blur-md ${
        isDark ? "bg-[#070d1a]/96 text-[#f4e7c3]" : "bg-[#f7f0de]/96 text-[#0f172a]"
      }`}
    >
      {/* Animated rotating phone outline */}
      <div className="relative mb-7 flex items-center justify-center w-24 h-24">
        <span
          aria-hidden="true"
          className={`absolute inset-0 border rounded-none opacity-45 ${
            isDark ? "border-[#d4af5e]" : "border-[#9c7426]"
          }`}
        />
        <motion.div
          animate={{ rotate: [0, 90, 90, 0] }}
          transition={{
            duration: 2.6,
            repeat: Infinity,
            ease: "easeInOut",
            times: [0, 0.4, 0.72, 1],
          }}
        >
          <Smartphone
            className={`w-12 h-12 ${isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"}`}
            strokeWidth={1.6}
          />
        </motion.div>
      </div>

      <h2
        style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
        className={`text-xl sm:text-2xl font-bold uppercase tracking-[0.08em] mb-2.5 ${
          isDark ? "text-[#f0cf7b]" : "text-[#0f172a]"
        }`}
      >
        Rotate Your Device
      </h2>

      <p
        className={`max-w-xs text-xs sm:text-sm font-medium leading-relaxed mb-7 ${
          isDark ? "text-[#cbd5e1]" : "text-[#475569]"
        }`}
      >
        Please turn your phone or tablet horizontally to play in landscape mode.
      </p>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        className={`px-5 py-2 border text-[11px] font-bold uppercase tracking-[0.16em] rounded-none transition-colors cursor-pointer ${
          isDark
            ? "border-[#d4af5e]/60 text-[#f4e7c3] hover:bg-[#d4af5e]/15"
            : "border-[#9c7426]/60 text-[#0f172a] hover:bg-[#9c7426]/12"
        }`}
      >
        Preview Anyway
      </button>
    </div>
  );
}
