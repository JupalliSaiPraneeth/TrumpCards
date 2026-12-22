"use client";

import { motion } from "framer-motion";
import { ArrowRight, Skull } from "lucide-react";
import { formatAttributeValue } from "@/data/characters";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { Player, RoundResult } from "@/types/game";

interface ResultAnnouncementProps {
  result: RoundResult;
  players: Player[];
  onNext: () => void;
  isFinalRound: boolean;
  onlyAIRemaining?: boolean;
  canNext?: boolean;
}

export function ResultAnnouncement({
  result,
  players,
  onNext,
  isFinalRound,
  onlyAIRemaining = false,
  canNext = true,
}: ResultAnnouncementProps) {
  const isDark = useSiteTheme() === "mono";
  const winner = result.winnerId
    ? players.find((p) => p.id === result.winnerId)
    : null;
  const winnerEntry = result.winnerId
    ? result.entries.find((e) => e.playerId === result.winnerId)
    : null;

  const eliminatedNames = result.newlyEliminatedIds
    .map((id) => players.find((p) => p.id === id)?.name)
    .filter(Boolean);

  return (
    <motion.div
      initial={{ y: 10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.24 }}
      className={`w-full max-w-2xl mx-auto border rounded-none px-3 py-2 sm:px-5 sm:py-2.5 backdrop-blur-[3px] ${
        isDark
          ? "bg-black/32 border-[#d4af5e]/50"
          : "bg-white/36 border-[#9c7426]/45"
      }`}
    >
      <div className="flex flex-row items-center justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0">
          {result.isTie ? (
            <>
              <div className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#ea580c]">
                Tie • {formatAttributeValue(result.category, result.highestValue)}
              </div>
              <p
                className={`text-xs sm:text-sm font-bold mt-0.5 leading-tight ${
                  isDark ? "text-[#f8fafc]" : "text-[#0f172a]"
                }`}
              >
                {result.potAfter} cards to Central Pot.
              </p>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider leading-tight">
                <span className={isDark ? "text-[#4ade80]" : "text-[#16a34a]"}>
                  {result.usedSuddenDeath ? "Sudden Death" : "Winner"}
                </span>
                <span className={isDark ? "text-white/25" : "text-[#cbd5e1]"}>•</span>
                <span className={isDark ? "text-[#cbd5e1]" : "text-[#475569]"}>
                  {formatAttributeValue(result.category, result.highestValue)}
                </span>
                <span className={isDark ? "text-white/25" : "text-[#cbd5e1]"}>•</span>
                <span className={isDark ? "text-[#f0cf7b]" : "text-[#0f172a]"}>
                  +{result.entries.length + result.potAwarded}
                </span>
              </div>
              <h3
                className={`text-xs sm:text-lg font-black truncate mt-0.5 ${
                  isDark ? "text-[#ffffff]" : "text-[#0f172a]"
                }`}
              >
                {winner?.name} ({winnerEntry?.card.name})
              </h3>
            </>
          )}

          {eliminatedNames.length > 0 && (
            <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-[#ef4444]">
              <Skull className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              {eliminatedNames.join(", ")} out
            </div>
          )}
        </div>

        {canNext ? (
          <button
            onClick={onNext}
            style={
              isDark
                ? { backgroundColor: "#ffffff", color: "#0f172a" }
                : { backgroundColor: "#0f172a", color: "#ffffff" }
            }
            className="shrink-0 px-3 sm:px-5 py-2 sm:py-2.5 text-[10px] sm:text-xs font-extrabold uppercase tracking-widest rounded-none flex items-center justify-center gap-1 sm:gap-1.5 hover:opacity-92 transition cursor-pointer"
          >
            <span>
              {onlyAIRemaining
                ? "AI Winner"
                : isFinalRound
                ? "Standings"
                : "Next"}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span
            className={`shrink-0 px-3 py-1.5 border text-[10px] font-bold uppercase tracking-wider rounded-none whitespace-nowrap ${
              isDark
                ? "border-[#d4af5e]/45 text-[#f0cf7b]"
                : "border-[#9c7426]/45 text-[#8a6113]"
            }`}
          >
            Waiting...
          </span>
        )}
      </div>
    </motion.div>
  );
}
