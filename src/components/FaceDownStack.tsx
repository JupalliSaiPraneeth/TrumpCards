"use client";

import { motion } from "framer-motion";
import { CardBackDesign } from "./CardBackDesign";
import { useSiteTheme } from "@/hooks/useSiteTheme";

interface FaceDownStackProps {
  label: string;
  cardCount: number;
  isActive?: boolean;
  interactive?: boolean;
  prompt?: string;
  width?: string;
  height?: string;
  onClick?: () => void;
}

/**
 * Tactile sharp-edged face-down card stack (/backsidecard.jpeg) with layered deck depth.
 * Used in 2-player duels so each player keeps their pile face-down and taps to flip their top card.
 */
export function FaceDownStack({
  label,
  cardCount,
  isActive = false,
  interactive = false,
  prompt,
  width = "clamp(144px, min(42vw, 26dvh), 240px)",
  height,
  onClick,
}: FaceDownStackProps) {
  const isDark = useSiteTheme() === "mono";
  const layers = Math.min(4, Math.max(0, Math.floor(cardCount / 3)));

  const Wrapper = interactive ? motion.button : motion.div;

  return (
    <div className="flex flex-col items-center gap-1.5 sm:gap-2 shrink-0">
      {/* Player label chip */}
      <span
        className={`px-2.5 py-0.5 border font-bold uppercase tracking-wider truncate rounded-none max-w-full leading-tight backdrop-blur-[2px] text-[10px] sm:text-xs ${
          isActive
            ? isDark
              ? "bg-black/45 border-[#d4af5e]/80 text-[#f7eccb]"
              : "bg-white/55 border-[#9c7426]/80 text-[#0f172a]"
            : isDark
              ? "bg-black/30 border-[#d4af5e]/35 text-[#cbd5e1]"
              : "bg-white/35 border-[#9c7426]/35 text-[#334155]"
        }`}
      >
        {label}
      </span>

      {/* Layered physical card stack */}
      <Wrapper
        {...(interactive ? { type: "button" as const, onClick } : {})}
        whileHover={interactive ? { y: -6, scale: 1.03 } : undefined}
        whileTap={interactive ? { scale: 0.96, y: 0 } : undefined}
        animate={
          isActive
            ? {
                y: [0, -3, 0],
              }
            : { y: 0 }
        }
        transition={
          isActive
            ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
            : { type: "spring", stiffness: 280, damping: 24 }
        }
        style={{ width, ...(height ? { height } : {}) }}
        aria-label={interactive ? `Tap to reveal ${label}'s card` : `${label}'s card stack`}
        className={`relative ${height ? "" : "aspect-[5/7]"} rounded-none select-none focus:outline-none ${
          interactive ? "cursor-pointer group" : "cursor-default"
        }`}
      >
        {/* Depth stack offset cards beneath top card */}
        {Array.from({ length: layers }).map((_, i) => {
          const offset = (layers - i) * 3;
          return (
            <span
              key={i}
              aria-hidden="true"
              style={{
                transform: `translate(${offset}px, ${offset}px)`,
              }}
              className={`absolute inset-0 border rounded-none ${
                isDark
                  ? "bg-[#0a1426] border-[#d4af5e]/35"
                  : "bg-[#f8f5ec] border-[#9c7426]/35"
              }`}
            />
          );
        })}

        {/* Active pulsing gold outer halo */}
        {isActive && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 border border-[#d4af5e] opacity-75 shadow-[0_0_24px_rgba(212,175,94,0.45)]"
          />
        )}

        {/* Top face-down card (/backsidecard.jpeg) */}
        <div
          className={`relative w-full h-full border rounded-none p-[5px] sm:p-[6px] shadow-[0_14px_30px_rgba(0,0,0,0.34)] transition-shadow ${
            isActive
              ? isDark
                ? "bg-[#0d1628] border-[#e6be58]"
                : "bg-white border-[#b8923e]"
              : isDark
                ? "bg-[#0d1628] border-[#d4af5e]/50 opacity-85"
                : "bg-white border-[#9c7426]/45 opacity-90"
          } ${interactive ? "group-hover:shadow-[0_18px_36px_rgba(212,175,94,0.42)]" : ""}`}
        >
          <CardBackDesign />

          {/* Clean floating tap prompt centered on active interactive stack */}
          {interactive && prompt && (
            <div className="pointer-events-none absolute inset-x-1.5 bottom-2 sm:bottom-3 flex justify-center">
              <span
                className={`px-2.5 py-1 border text-[9px] sm:text-[10px] font-extrabold uppercase tracking-[0.14em] rounded-none shadow-md whitespace-nowrap ${
                  isDark
                    ? "bg-[#091529]/92 border-[#e6be58] text-[#fff6d6]"
                    : "bg-[#0f172a]/92 border-[#b8923e] text-[#fef9e7]"
                }`}
              >
                {prompt}
              </span>
            </div>
          )}
        </div>
      </Wrapper>

      {/* Subtle card count caption */}
      <span
        className={`text-[10px] sm:text-[11px] font-bold tabular-nums tracking-wide ${
          isDark ? "text-[#cbd5e1]" : "text-[#475569]"
        }`}
      >
        {cardCount} card{cardCount === 1 ? "" : "s"}
      </span>
    </div>
  );
}
