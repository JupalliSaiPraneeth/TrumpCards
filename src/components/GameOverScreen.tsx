"use client";

import Image from "next/image";
import { useMemo } from "react";
import { motion } from "framer-motion";
import { getAvatarPreset } from "@/data/avatars";
import { getFinalStandings } from "@/lib/gameEngine";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { GameState } from "@/types/game";

interface GameOverScreenProps {
  state: GameState;
  onPlayAgain: () => void;
  onChangePlayers: () => void;
  onHome: () => void;
}

/** Clean, non-scrolling, theme-aware victory presentation with crisp modern typography. */
export function GameOverScreen({
  state,
  onPlayAgain,
  onChangePlayers,
  onHome,
}: GameOverScreenProps) {
  const isDark = useSiteTheme() === "mono";
  const standings = useMemo(() => getFinalStandings(state), [state]);
  const champion = standings[0];

  const biggestPot = useMemo(
    () => state.history.reduce((max, r) => Math.max(max, r.potAwarded), 0),
    [state.history]
  );

  const longestStreak = useMemo(
    () => state.players.reduce((max, p) => Math.max(max, p.bestStreak), 0),
    [state.players]
  );

  return (
    <main className="relative z-10 h-full w-full overflow-hidden flex flex-col items-center justify-center px-3.5 sm:px-6 py-2.5 sm:py-5">
      <motion.div
        initial={{ y: 14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full max-w-md sm:max-w-lg lg:max-w-xl flex flex-col items-center text-center"
      >
        {/* Inline Champion Heading: {Name} + static win.png badge */}
        {champion && (
          <div className="mb-3 sm:mb-5">
            <p
              className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.28em] mb-1 sm:mb-2 ${
                isDark ? "text-[#e5d5ad]/80" : "text-[#8a6113]"
              }`}
            >
              Champion
            </p>
            <h1
              style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
              className={`flex flex-wrap items-center justify-center gap-1 sm:gap-3 text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-[0.04em] leading-none ${
                isDark
                  ? "text-[#ffffff] drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)]"
                  : "text-[#0f172a] drop-shadow-[0_2px_10px_rgba(255,255,255,0.8)]"
              }`}
            >
              <span>{champion.name}</span>
              <span className="landscape-gameover-badge relative inline-block w-32 h-16 sm:w-48 sm:h-24 lg:w-64 lg:h-36 -my-2.5 sm:-my-4 lg:-my-7 shrink-0 select-none pointer-events-none drop-shadow-[0_8px_22px_rgba(234,179,8,0.45)]">
                <Image
                  src="/win-clean.png"
                  alt="Winner"
                  fill
                  priority
                  sizes="(max-width: 640px) 160px, 280px"
                  className="object-contain scale-[1.18]"
                  draggable={false}
                />
              </span>
            </h1>
            <p
              className={`text-xs sm:text-sm font-semibold mt-2.5 sm:mt-3 ${
                isDark ? "text-[#cbd5e1]" : "text-[#334155]"
              }`}
            >
              {champion.deck.length} cards · {state.round} rounds
              {Boolean(state.autoSimulatedRounds && state.autoSimulatedRounds > 0) && (
                <span className={isDark ? "text-[#94a3b8]" : "text-[#64748b]"}>
                  {" "}
                  ({state.autoSimulatedRounds} AI rounds skipped)
                </span>
              )}
            </p>
          </div>
        )}

        {/* Open minimal stats strip */}
        <div
          className={`w-full grid grid-cols-3 divide-x border-y py-2 sm:py-3 mb-3 sm:mb-4 ${
            isDark
              ? "divide-white/15 border-white/15"
              : "divide-[#0f172a]/15 border-[#0f172a]/15"
          }`}
        >
          <div>
            <div
              style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
              className={`text-lg sm:text-2xl font-bold tabular-nums leading-none ${
                isDark ? "text-[#f4e4b5]" : "text-[#8a6113]"
              }`}
            >
              {state.round}
            </div>
            <div
              className={`text-[10px] font-semibold uppercase tracking-[0.18em] mt-1.5 ${
                isDark ? "text-[#94a3b8]" : "text-[#475569]"
              }`}
            >
              Rounds
            </div>
          </div>
          <div>
            <div
              style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
              className={`text-lg sm:text-2xl font-bold tabular-nums leading-none ${
                isDark ? "text-[#f4e4b5]" : "text-[#8a6113]"
              }`}
            >
              {biggestPot > 0 ? biggestPot : state.players.length}
            </div>
            <div
              className={`text-[10px] font-semibold uppercase tracking-[0.18em] mt-1.5 ${
                isDark ? "text-[#94a3b8]" : "text-[#475569]"
              }`}
            >
              {biggestPot > 0 ? "Max Pot" : "Peak Duel"}
            </div>
          </div>
          <div>
            <div
              style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
              className={`text-lg sm:text-2xl font-bold tabular-nums leading-none ${
                isDark ? "text-[#f4e4b5]" : "text-[#8a6113]"
              }`}
            >
              {longestStreak}x
            </div>
            <div
              className={`text-[10px] font-semibold uppercase tracking-[0.18em] mt-1.5 ${
                isDark ? "text-[#94a3b8]" : "text-[#475569]"
              }`}
            >
              Streak
            </div>
          </div>
        </div>

        {/* Clean frosted standings list */}
        <div
          className={`w-full backdrop-blur-md border divide-y mb-3.5 sm:mb-5 text-left ${
            isDark
              ? "bg-[#0d1526]/78 border-white/12 divide-white/8"
              : "bg-white/90 border-[#cbd5e1] divide-[#e2e8f0] shadow-[0_12px_32px_rgba(15,23,42,0.1)]"
          }`}
        >
          {standings.map((p, idx) => {
            const accent = getAvatarPreset(p.avatarId).color;
            const isChamp = idx === 0;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-3 px-3 sm:px-4 ${
                  standings.length >= 5 ? "py-1.5" : "py-1.5 sm:py-2.5"
                } ${
                  isChamp
                    ? isDark
                      ? "bg-white/[0.06]"
                      : "bg-[#fef9e7]"
                    : ""
                }`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <span
                    className={`text-xs font-bold w-5 tabular-nums shrink-0 ${
                      isDark ? "text-[#94a3b8]" : "text-[#64748b]"
                    }`}
                  >
                    {idx + 1}.
                  </span>
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: isChamp ? (isDark ? "#f0cf7b" : "#b8923e") : accent }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 leading-tight">
                    <div
                      className={`text-xs sm:text-sm font-bold truncate ${
                        isChamp
                          ? isDark
                            ? "text-[#ffffff]"
                            : "text-[#0f172a]"
                          : isDark
                          ? "text-[#e2e8f0]"
                          : "text-[#1e293b]"
                      }`}
                    >
                      {p.name}
                    </div>
                    <div
                      className={`text-[10px] sm:text-[11px] font-medium ${
                        isDark ? "text-[#94a3b8]" : "text-[#64748b]"
                      }`}
                    >
                      {p.roundsWon} won · {p.bestStreak}x best
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs font-bold tabular-nums shrink-0 ${
                    isChamp
                      ? isDark
                        ? "text-[#f4e4b5]"
                        : "text-[#8a6113]"
                      : isDark
                      ? "text-[#cbd5e1]"
                      : "text-[#334155]"
                  }`}
                >
                  {p.deck.length} cards
                </span>
              </div>
            );
          })}
        </div>

        {/* Simple, crisp buttons */}
        <div className="flex items-center justify-center gap-2 sm:gap-3 w-full">
          <button
            onClick={onPlayAgain}
            style={
              isDark
                ? { backgroundColor: "#ffffff", color: "#0f172a" }
                : { backgroundColor: "#0f172a", color: "#ffffff" }
            }
            className="px-4 sm:px-7 py-2 sm:py-2.5 rounded-none text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.12em] sm:tracking-[0.16em] hover:opacity-90 transition cursor-pointer shadow-sm whitespace-nowrap"
          >
            Play Again
          </button>
          <button
            onClick={onChangePlayers}
            className={`px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-none text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] sm:tracking-[0.16em] border transition cursor-pointer whitespace-nowrap ${
              isDark
                ? "text-[#e2e8f0] hover:text-[#ffffff] bg-white/[0.06] hover:bg-white/[0.12] border-white/25"
                : "text-[#0f172a] bg-white/92 hover:bg-[#f1f5f9] border-[#cbd5e1] shadow-sm"
            }`}
          >
            Players
          </button>
          <button
            onClick={onHome}
            className={`px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-none text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] sm:tracking-[0.16em] border transition cursor-pointer whitespace-nowrap ${
              isDark
                ? "text-[#e2e8f0] hover:text-[#ffffff] bg-white/[0.06] hover:bg-white/[0.12] border-white/25"
                : "text-[#0f172a] bg-white/92 hover:bg-[#f1f5f9] border-[#cbd5e1] shadow-sm"
            }`}
          >
            Home
          </button>
        </div>
      </motion.div>
    </main>
  );
}
