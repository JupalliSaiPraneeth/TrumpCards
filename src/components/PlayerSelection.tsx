"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Bot, Play, Users } from "lucide-react";
import { AVATAR_PRESETS, DEFAULT_AI_OPPONENTS } from "@/data/avatars";
import { CHARACTER_CARDS } from "@/data/characters";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { PlayerConfig } from "@/types/game";

interface PlayerSelectionProps {
  initialPlayerCount?: number;
  initialAiCount?: number;
  initialDifficulty?: "easy" | "normal" | "smart";
  onBack: () => void;
  onStart: (
    configs: PlayerConfig[],
    mode: "single" | "multi",
    aiDifficulty: "easy" | "normal" | "smart",
    playerCount: number,
    aiCount: number
  ) => void;
}

const DEFAULT_HUMAN_NAMES = [
  "Player 1",
  "Player 2",
  "Player 3",
  "Player 4",
  "Player 5",
  "Player 6",
];

export function PlayerSelection({
  initialPlayerCount = 1,
  initialAiCount = 2,
  initialDifficulty = "normal",
  onBack,
  onStart,
}: PlayerSelectionProps) {
  const [humanCount, setHumanCount] = useState(initialPlayerCount);
  const [aiCount, setAiCount] = useState(initialAiCount);
  const [difficulty, setDifficulty] = useState<"easy" | "normal" | "smart">(
    initialDifficulty
  );
  const [names, setNames] = useState<string[]>(DEFAULT_HUMAN_NAMES);
  const isDark = useSiteTheme() === "mono";

  const isSolo = humanCount === 1;
  const totalPlayers = isSolo ? 1 + aiCount : humanCount;
  const cardsEach = Math.floor(CHARACTER_CARDS.length / totalPlayers);
  const leftoverCount = CHARACTER_CARDS.length - cardsEach * totalPlayers;

  const handleStart = () => {
    const configs: PlayerConfig[] = [];
    for (let i = 0; i < humanCount; i += 1) {
      configs.push({
        id: `p-${i + 1}`,
        name: names[i].trim() || `Player ${i + 1}`,
        avatarId: AVATAR_PRESETS[i % AVATAR_PRESETS.length].id,
        isAI: false,
      });
    }
    if (isSolo) {
      for (let i = 0; i < aiCount; i += 1) {
        const aiPreset = DEFAULT_AI_OPPONENTS[i % DEFAULT_AI_OPPONENTS.length];
        configs.push({
          id: `ai-${i + 1}`,
          name: aiPreset.name,
          avatarId: aiPreset.avatarId,
          isAI: true,
          aiDifficulty: difficulty,
        });
      }
    }
    onStart(configs, isSolo ? "single" : "multi", difficulty, humanCount, aiCount);
  };

  return (
    <main className="relative z-10 h-full w-full max-w-4xl 2xl:max-w-5xl mx-auto px-3 sm:px-6 py-2 sm:py-5 flex items-center justify-center overflow-hidden">
      <motion.div
        initial={{ y: 14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
        className={`landscape-setup-card w-full rounded-2xl border p-3.5 sm:p-6 lg:p-8 backdrop-blur-md transition-colors ${
          isDark
            ? "bg-[#111827]/95 border-[#273248] shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
            : "bg-white/94 border-[#cbd5e1] shadow-[0_20px_50px_rgba(15,23,42,0.14)]"
        }`}
      >
        {/* Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 pb-2.5 sm:pb-4 mb-3 sm:mb-5 border-b ${
            isDark ? "border-[#232f45]" : "border-[#e2e8f0]"
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              onClick={onBack}
              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                isDark
                  ? "bg-[#1c2638] hover:bg-[#26334c] border-[#2f3d56] text-[#f1f5f9]"
                  : "bg-[#f8fafc] hover:bg-[#e2e8f0] border-[#cbd5e1] text-[#0f172a]"
              }`}
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h2
              className={`text-base sm:text-2xl font-extrabold tracking-tight ${
                isDark ? "text-[#ffffff]" : "text-[#0f172a]"
              }`}
            >
              Match Setup
            </h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg border text-[10px] sm:text-[11px] font-bold uppercase tracking-wider ${
              isDark
                ? "bg-[#172133] border-[#2d3a52] text-[#cbd5e1]"
                : "bg-[#f1f5f9] border-[#cbd5e1] text-[#334155]"
            }`}
          >
            {isSolo ? (
              <Bot className="w-3.5 h-3.5" />
            ) : (
              <Users className="w-3.5 h-3.5" />
            )}
            {isSolo ? "Solo vs AI" : "Local Multi"}
          </span>
        </div>

        {/* Players 1–6 Tiles — single compact row on all widths */}
        <div className="mb-3 sm:mb-5">
          <div
            className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] mb-1.5 sm:mb-2.5 ${
              isDark ? "text-[#8b9bb4]" : "text-[#64748b]"
            }`}
          >
            Players
          </div>
          <div className="grid grid-cols-6 gap-1.5 sm:gap-3">
            {[1, 2, 3, 4, 5, 6].map((count) => {
              const active = humanCount === count;
              return (
                <button
                  key={count}
                  onClick={() => setHumanCount(count)}
                  style={
                    active
                      ? isDark
                        ? { backgroundColor: "#ffffff", color: "#0f172a" }
                        : { backgroundColor: "#0f172a", color: "#ffffff" }
                      : undefined
                  }
                  className={`py-2 sm:py-3.5 rounded-lg sm:rounded-xl border transition-all cursor-pointer ${
                    active
                      ? isDark
                        ? "border-[#ffffff] shadow-[0_6px_20px_rgba(255,255,255,0.14)]"
                        : "border-[#0f172a] shadow-[0_8px_20px_rgba(15,23,42,0.18)]"
                      : isDark
                      ? "bg-[#1a2436] hover:bg-[#222f46] text-[#f1f5f9] border-[#2c3a52] hover:border-[#425577]"
                      : "bg-[#f8fafc] hover:bg-[#eef2f6] text-[#0f172a] border-[#cbd5e1] hover:border-[#94a3b8]"
                  }`}
                >
                  <span className="block text-base sm:text-xl font-extrabold leading-none">
                    {count}
                  </span>
                  <span
                    className={`hidden sm:block text-[10px] font-bold uppercase tracking-wider mt-1.5 ${
                      active
                        ? isDark
                          ? "text-[#475569]"
                          : "text-[#cbd5e1]"
                        : isDark
                        ? "text-[#8b9bb4]"
                        : "text-[#64748b]"
                    }`}
                  >
                    {count === 1 ? "Solo" : "Human"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Solo AI Opponents & Difficulty Bar */}
        {isSolo && (
          <div
            className={`mb-3 sm:mb-5 px-2.5 sm:px-4 py-2 sm:py-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 sm:gap-3 ${
              isDark
                ? "bg-[#182132] border-[#2b3850]"
                : "bg-[#f8fafc] border-[#cbd5e1]"
            }`}
          >
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <span
                className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] ${
                  isDark ? "text-[#8b9bb4]" : "text-[#64748b]"
                }`}
              >
                AI
              </span>
              <div className="inline-flex items-center gap-1 sm:gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => {
                  const selected = aiCount === n;
                  return (
                    <button
                      key={n}
                      onClick={() => setAiCount(n)}
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md text-xs font-bold border transition-colors cursor-pointer ${
                        selected
                          ? isDark
                            ? "bg-[#22304a] text-[#ffffff] border-[#e2e8f0]"
                            : "bg-[#0f172a] text-[#ffffff] border-[#0f172a]"
                          : isDark
                          ? "bg-[#1f2a3e] hover:bg-[#283650] text-[#cbd5e1] border-[#303f59]"
                          : "bg-white hover:bg-[#e2e8f0] text-[#334155] border-[#cbd5e1]"
                      }`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className={`inline-flex rounded-lg border overflow-hidden ${
                isDark ? "border-[#2f3e58]" : "border-[#cbd5e1]"
              }`}
            >
              {(["easy", "normal", "smart"] as const).map((d, i) => {
                const selected = difficulty === d;
                return (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    style={
                      selected
                        ? isDark
                          ? { backgroundColor: "#ffffff", color: "#0f172a" }
                          : { backgroundColor: "#0f172a", color: "#ffffff" }
                        : undefined
                    }
                    className={`px-2.5 sm:px-3.5 h-7 sm:h-8 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                      i > 0
                        ? isDark
                          ? "border-l border-[#2f3e58]"
                          : "border-l border-[#cbd5e1]"
                        : ""
                    } ${
                      selected
                        ? ""
                        : isDark
                        ? "bg-[#172133] hover:bg-[#22304a] text-[#cbd5e1]"
                        : "bg-white hover:bg-[#e2e8f0] text-[#334155]"
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Player Cards Grid — 2 columns even on mobile so 6 players fit without scroll */}
        <div
          className={`grid gap-2 sm:gap-3.5 mb-3.5 sm:mb-6 ${
            humanCount === 1 ? "grid-cols-1" : "grid-cols-2"
          }`}
        >
          {Array.from({ length: humanCount }).map((_, idx) => (
            <div
              key={idx}
              className={`rounded-xl border p-2 sm:p-3.5 ${
                isDark
                  ? "bg-[#182132] border-[#2b3850]"
                  : "bg-[#f8fafc] border-[#cbd5e1]"
              }`}
            >
              <label
                className={`block text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.14em] mb-1 sm:mb-1.5 ${
                  isDark ? "text-[#8b9bb4]" : "text-[#64748b]"
                }`}
              >
                Player {idx + 1}
              </label>
              <input
                type="text"
                maxLength={14}
                value={names[idx]}
                onChange={(e) => {
                  const val = e.target.value;
                  setNames((prev) => {
                    const next = [...prev];
                    next[idx] = val;
                    return next;
                  });
                }}
                placeholder={`Player ${idx + 1}`}
                className={`w-full px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border text-xs sm:text-sm font-semibold focus:outline-none transition-colors ${
                  isDark
                    ? "bg-[#101827] border-[#2d3c56] focus:border-[#64748b] text-[#f8fafc] placeholder-[#64748b]"
                    : "bg-white border-[#cbd5e1] focus:border-[#0f172a] text-[#0f172a] placeholder-[#94a3b8]"
                }`}
              />
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          className={`flex flex-row items-center justify-between gap-2.5 sm:gap-4 pt-3 sm:pt-4 border-t ${
            isDark ? "border-[#232f45]" : "border-[#e2e8f0]"
          }`}
        >
          <p
            className={`text-[11px] sm:text-sm font-medium tabular-nums leading-tight ${
              isDark ? "text-[#94a3b8]" : "text-[#475569]"
            }`}
          >
            {CHARACTER_CARDS.length} ÷ {totalPlayers} ={" "}
            <strong
              className={`font-extrabold ${
                isDark ? "text-[#f8fafc]" : "text-[#0f172a]"
              }`}
            >
              {cardsEach} each
            </strong>
            {leftoverCount > 0 ? ` (+${leftoverCount})` : ""}
          </p>

          <button
            onClick={handleStart}
            style={
              isDark
                ? { backgroundColor: "#ffffff", color: "#0f172a" }
                : { backgroundColor: "#0f172a", color: "#ffffff" }
            }
            className={`shrink-0 px-4 sm:px-7 py-2.5 sm:py-3 rounded-lg hover:opacity-92 text-[11px] sm:text-sm font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 sm:gap-2 transition-all active:scale-[0.98] cursor-pointer ${
              isDark
                ? "shadow-[0_6px_20px_rgba(255,255,255,0.12)]"
                : "shadow-[0_8px_22px_rgba(15,23,42,0.2)]"
            }`}
          >
            <Play
              className={`w-3.5 h-3.5 ${
                isDark
                  ? "fill-[#0f172a] text-[#0f172a]"
                  : "fill-[#ffffff] text-[#ffffff]"
              }`}
            />
            Deal &amp; Play
          </button>
        </div>
      </motion.div>
    </main>
  );
}
