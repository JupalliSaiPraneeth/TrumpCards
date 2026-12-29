"use client";

import { motion } from "framer-motion";
import { getAvatarPreset } from "@/data/avatars";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { Player } from "@/types/game";

interface PlayerProfileProps {
  player: Player;
  isActive: boolean;
  isRoundWinner?: boolean;
  isTied?: boolean;
  compact?: boolean;
  totalCards?: number;
}

/** Minimal, sharp-edged inline scoreboard cell — name, dot, and card count only. */
export function PlayerProfile({
  player,
  isActive,
  isRoundWinner = false,
  isTied = false,
  compact = false,
}: PlayerProfileProps) {
  const isDark = useSiteTheme() === "mono";
  const accent = getAvatarPreset(player.avatarId).color;

  const surfaceClass = player.eliminated
    ? "opacity-40 bg-transparent"
    : isRoundWinner
    ? isDark
      ? "bg-[#22c55e]/20"
      : "bg-[#16a34a]/14"
    : isTied
    ? isDark
      ? "bg-[#f59e0b]/20"
      : "bg-[#d97706]/14"
    : isActive
    ? isDark
      ? "bg-[#d4af5e]/18"
      : "bg-[#b8923e]/14"
    : "bg-transparent";

  const underlineColor = player.eliminated
    ? "transparent"
    : isRoundWinner
    ? isDark
      ? "#4ade80"
      : "#16a34a"
    : isTied
    ? isDark
      ? "#fbbf24"
      : "#d97706"
    : isActive
    ? isDark
      ? "#d4af5e"
      : "#b8923e"
    : "transparent";

  const countColor = player.eliminated
    ? isDark
      ? "text-[#64748b]"
      : "text-[#94a3b8]"
    : isRoundWinner
    ? isDark
      ? "text-[#86efac]"
      : "text-[#15803d]"
    : isTied
    ? isDark
      ? "text-[#fcd34d]"
      : "text-[#b45309]"
    : isActive
    ? isDark
      ? "text-[#f0cf7b]"
      : "text-[#8a6113]"
    : isDark
    ? "text-[#f8fafc]"
    : "text-[#0f172a]";

  return (
    <motion.div
      layout
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      className={`relative flex items-center justify-between gap-2 sm:gap-3 lg:gap-4 w-auto shrink-0 min-w-0 border-r last:border-r-0 transition-colors ${
        isDark ? "border-[#d4af5e]/25" : "border-[#9c7426]/25"
      } ${surfaceClass} ${
        compact
          ? "px-2 sm:px-3.5 lg:px-4.5 py-1 sm:py-1.5 lg:py-2"
          : "px-2.5 sm:px-4 lg:px-5 py-1 sm:py-2 lg:py-2.5"
      }`}
    >
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <span
          className="w-1.5 h-1.5 sm:w-2 sm:h-2 lg:w-2.5 lg:h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: player.eliminated ? "#64748b" : accent }}
          aria-hidden="true"
        />
        <span
          className={`text-[11px] sm:text-xs lg:text-[14px] font-bold truncate ${
            player.eliminated
              ? "line-through"
              : isActive || isRoundWinner
              ? isDark
                ? "text-[#ffffff]"
                : "text-[#0f172a]"
              : isDark
              ? "text-[#e2e8f0]"
              : "text-[#334155]"
          }`}
        >
          {player.name}
        </span>
        {player.streak >= 2 && !player.eliminated && (
          <span
            className={`hidden sm:inline text-[9px] lg:text-[10px] font-extrabold ${
              isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"
            }`}
          >
            {player.streak}x
          </span>
        )}
      </div>

      <span
        className={`shrink-0 text-[11px] sm:text-sm lg:text-base font-extrabold tabular-nums leading-none ${countColor}`}
      >
        {player.eliminated ? "OUT" : player.deck.length}
      </span>

      {/* Subtle bottom status underline for active turn / winner / tie */}
      <span
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] transition-colors"
        style={{ backgroundColor: underlineColor }}
        aria-hidden="true"
      />
    </motion.div>
  );
}
