"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ATTRIBUTE_MAP } from "@/data/characters";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { AttributeKey } from "@/types/game";

interface CountdownProps {
  value: number | null; // 3, 2, 1, 0 ("REVEAL")
  category: AttributeKey | null;
}

export function Countdown({ value, category }: CountdownProps) {
  const isDark = useSiteTheme() === "mono";
  const catMeta = category ? ATTRIBUTE_MAP[category] : null;

  return (
    <AnimatePresence mode="wait">
      {value !== null && (
        <motion.div
          key="countdown-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className={`fixed inset-0 z-40 pointer-events-none flex flex-col items-center justify-center backdrop-blur-[3px] ${
            isDark ? "bg-black/55" : "bg-white/60"
          }`}
        >
          {catMeta && (
            <div
              className={`mb-3 px-3.5 py-1 text-xs font-extrabold uppercase tracking-[0.2em] rounded-none border ${
                isDark
                  ? "bg-[#091529] border-[#d4af5e]/70 text-[#f0cf7b]"
                  : "bg-[#0f172a] border-[#0f172a] text-white"
              }`}
            >
              {catMeta.label}
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={value}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.35, opacity: 0 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
              className={`font-black tabular-nums select-none leading-none ${
                isDark
                  ? "text-[#fff8dc] drop-shadow-[0_6px_28px_rgba(212,175,94,0.5)]"
                  : "text-[#0f172a] drop-shadow-[0_4px_20px_rgba(255,255,255,0.85)]"
              } ${
                value === 0
                  ? "text-4xl sm:text-7xl tracking-[0.14em]"
                  : "text-8xl sm:text-[9rem]"
              }`}
            >
              {value === 0 ? "REVEAL" : value}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
