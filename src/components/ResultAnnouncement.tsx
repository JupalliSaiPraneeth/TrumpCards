"use client";

import { motion } from "framer-motion";
import { ArrowRight, Scale, Skull, Trophy } from "lucide-react";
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
  compact?: boolean;
  stacked?: boolean;
}

export function ResultAnnouncement({
  result,
  players,
  onNext,
  isFinalRound,
  onlyAIRemaining = false,
  canNext = true,
  compact = false,
  stacked = false,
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

  if (stacked) {
    return (
      <motion.div
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.22 }}
        className={`relative w-full border rounded-none px-3 py-3 backdrop-blur-[4px] flex flex-col items-center text-center gap-2 ${
          isDark
            ? "bg-[#070b14]/82 border-[#d4af5e]/65 shadow-[0_10px_28px_rgba(0,0,0,0.48)]"
            : "bg-white/78 border-[#9c7426]/60 shadow-[0_8px_22px_rgba(15,23,42,0.14)]"
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-px -left-px w-2 h-2 border-t border-l ${
            isDark ? "border-[#f0cf7b]" : "border-[#9c7426]"
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-px -right-px w-2 h-2 border-t border-r ${
            isDark ? "border-[#f0cf7b]" : "border-[#9c7426]"
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-px -left-px w-2 h-2 border-b border-l ${
            isDark ? "border-[#f0cf7b]" : "border-[#9c7426]"
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-px -right-px w-2 h-2 border-b border-r ${
            isDark ? "border-[#f0cf7b]" : "border-[#9c7426]"
          }`}
        />

        {result.isTie ? (
          <>
            <div className="flex items-center justify-center gap-1 text-[9.5px] font-extrabold uppercase tracking-[0.14em] text-[#ea580c]">
              <Scale className="w-3.5 h-3.5 shrink-0" />
              <span>Tie</span>
            </div>
            <div
              className={`text-sm font-black tabular-nums leading-tight ${
                isDark ? "text-[#f8fafc]" : "text-[#0f172a]"
              }`}
            >
              {formatAttributeValue(result.category, result.highestValue)}
            </div>
            <p
              className={`text-[10.5px] font-semibold leading-snug ${
                isDark ? "text-[#f0cf7b]/85" : "text-[#475569]"
              }`}
            >
              {result.potAfter} cards to Central Pot
            </p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-center gap-1 text-[9.5px] font-extrabold uppercase tracking-[0.16em]">
              <Trophy
                className={`w-3.5 h-3.5 shrink-0 ${
                  isDark ? "text-[#4ade80]" : "text-[#16a34a]"
                }`}
              />
              <span className={isDark ? "text-[#4ade80]" : "text-[#16a34a]"}>
                {result.usedSuddenDeath ? "Sudden Death" : "Winner"}
              </span>
            </div>
            <div className="min-w-0 w-full">
              <h3
                className={`text-sm font-black truncate leading-tight ${
                  isDark ? "text-[#ffffff]" : "text-[#0f172a]"
                }`}
              >
                {winner?.name}
              </h3>
              <p
                className={`text-[10.5px] font-semibold truncate mt-0.5 ${
                  isDark ? "text-[#f0cf7b]/85" : "text-[#64748b]"
                }`}
              >
                {winnerEntry?.card.name}
              </p>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-extrabold tabular-nums">
              <span className={isDark ? "text-[#cbd5e1]" : "text-[#475569]"}>
                {formatAttributeValue(result.category, result.highestValue)}
              </span>
              <span className={isDark ? "text-white/25" : "text-[#cbd5e1]"}>•</span>
              <span className={isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"}>
                +{result.entries.length + result.potAwarded}
              </span>
            </div>
          </>
        )}

        {eliminatedNames.length > 0 && (
          <div className="inline-flex items-center gap-1 text-[9.5px] font-bold text-[#ef4444]">
            <Skull className="w-3 h-3" />
            {eliminatedNames.join(", ")} out
          </div>
        )}

        {canNext ? (
          <button
            onClick={onNext}
            style={
              isDark
                ? { backgroundColor: "#ffffff", color: "#0f172a" }
                : { backgroundColor: "#0f172a", color: "#ffffff" }
            }
            className="w-full py-2 px-3 text-[10.5px] font-extrabold uppercase tracking-[0.14em] rounded-none flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition cursor-pointer mt-0.5"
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
            className={`w-full py-1.5 border text-[9.5px] font-bold uppercase tracking-wider rounded-none text-center ${
              isDark
                ? "border-[#d4af5e]/45 text-[#f0cf7b]"
                : "border-[#9c7426]/45 text-[#8a6113]"
            }`}
          >
            Waiting...
          </span>
        )}
      </motion.div>
    );
  }

  if (compact) {
    return (
      <motion.div
        initial={{ y: 6, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="w-full flex items-center justify-center"
      >
        {canNext ? (
          <button
            onClick={onNext}
            style={
              isDark
                ? { backgroundColor: "#ffffff", color: "#0f172a" }
                : { backgroundColor: "#0f172a", color: "#ffffff" }
            }
            className={`px-6 py-2 text-[11px] font-extrabold uppercase tracking-[0.18em] rounded-none border flex items-center justify-center gap-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.28)] hover:opacity-92 active:scale-[0.97] transition cursor-pointer whitespace-nowrap ${
              isDark ? "border-[#d4af5e]/75" : "border-[#b8923e]/75"
            }`}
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
            className={`px-5 py-1.5 border text-[10px] font-bold uppercase tracking-[0.16em] rounded-none whitespace-nowrap backdrop-blur-[3px] ${
              isDark
                ? "bg-[#070b14]/78 border-[#d4af5e]/55 text-[#f0cf7b]"
                : "bg-white/75 border-[#9c7426]/50 text-[#8a6113]"
            }`}
          >
            Waiting...
          </span>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ y: 8, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.22 }}
      className={`relative w-fit max-w-full mx-auto border rounded-none backdrop-blur-[4px] ${
        compact
          ? "px-2.5 py-1.5"
          : "px-3.5 py-2 sm:px-5 sm:py-2.5 lg:px-6 lg:py-3"
      } ${
        isDark
          ? "bg-[#070b14]/78 border-[#d4af5e]/60 shadow-[0_6px_24px_rgba(0,0,0,0.45)]"
          : "bg-white/72 border-[#9c7426]/55 shadow-[0_6px_20px_rgba(15,23,42,0.12)]"
      }`}
    >
      {/* Subtle luxury corner ticks */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-px -left-px w-1.5 h-1.5 border-t border-l ${
          isDark ? "border-[#f0cf7b]" : "border-[#9c7426]"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-px -right-px w-1.5 h-1.5 border-t border-r ${
          isDark ? "border-[#f0cf7b]" : "border-[#9c7426]"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-px -left-px w-1.5 h-1.5 border-b border-l ${
          isDark ? "border-[#f0cf7b]" : "border-[#9c7426]"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-px -right-px w-1.5 h-1.5 border-b border-r ${
          isDark ? "border-[#f0cf7b]" : "border-[#9c7426]"
        }`}
      />

      <div
        className={`flex flex-row items-center ${
          compact ? "gap-2.5" : "gap-3.5 sm:gap-5 lg:gap-6"
        }`}
      >
        <div className="min-w-0">
          {result.isTie ? (
            <>
              <div className="flex items-center gap-1 text-[8.5px] sm:text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#ea580c] leading-tight">
                <Scale className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                <span>Tie</span>
                <span className={isDark ? "text-white/25" : "text-[#cbd5e1]"}>•</span>
                <span className="tabular-nums">
                  {formatAttributeValue(result.category, result.highestValue)}
                </span>
              </div>
              <p
                className={`font-bold mt-0.5 leading-tight truncate ${
                  compact ? "text-[11px]" : "text-xs sm:text-sm"
                } ${isDark ? "text-[#f8fafc]" : "text-[#0f172a]"}`}
              >
                {result.potAfter} cards to Central Pot
              </p>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 text-[8.5px] sm:text-[10px] font-extrabold uppercase tracking-[0.14em] leading-tight">
                <Trophy
                  className={`w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 ${
                    isDark ? "text-[#4ade80]" : "text-[#16a34a]"
                  }`}
                />
                <span className={isDark ? "text-[#4ade80]" : "text-[#16a34a]"}>
                  {result.usedSuddenDeath ? "Sudden Death" : "Winner"}
                </span>
                <span className={isDark ? "text-white/25" : "text-[#cbd5e1]"}>•</span>
                <span className={`tabular-nums ${isDark ? "text-[#cbd5e1]" : "text-[#475569]"}`}>
                  {formatAttributeValue(result.category, result.highestValue)}
                </span>
                <span className={isDark ? "text-white/25" : "text-[#cbd5e1]"}>•</span>
                <span className={`tabular-nums ${isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"}`}>
                  +{result.entries.length + result.potAwarded}
                </span>
                {compact && eliminatedNames.length > 0 && (
                  <>
                    <span className={isDark ? "text-white/25" : "text-[#cbd5e1]"}>•</span>
                    <span className="inline-flex items-center gap-0.5 text-[#ef4444]">
                      <Skull className="w-2.5 h-2.5" />
                      {eliminatedNames.join(", ")} out
                    </span>
                  </>
                )}
              </div>
              <h3
                className={`font-black truncate mt-0.5 leading-tight ${
                  compact
                    ? "text-[11px] max-w-[260px]"
                    : "text-xs sm:text-base lg:text-lg max-w-[360px]"
                } ${isDark ? "text-[#ffffff]" : "text-[#0f172a]"}`}
              >
                {winner?.name}{" "}
                <span
                  className={`font-semibold ${
                    isDark ? "text-[#f0cf7b]/85" : "text-[#64748b]"
                  }`}
                >
                  ({winnerEntry?.card.name})
                </span>
              </h3>
            </>
          )}

          {!compact && eliminatedNames.length > 0 && (
            <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-[#ef4444]">
              <Skull className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              {eliminatedNames.join(", ")} out
            </div>
          )}
        </div>

        {/* Hairline divider joining details & action */}
        <span
          aria-hidden="true"
          className={`self-stretch w-px shrink-0 ${
            isDark ? "bg-[#d4af5e]/30" : "bg-[#9c7426]/30"
          }`}
        />

        {canNext ? (
          <button
            onClick={onNext}
            style={
              isDark
                ? { backgroundColor: "#ffffff", color: "#0f172a" }
                : { backgroundColor: "#0f172a", color: "#ffffff" }
            }
            className={`shrink-0 font-extrabold uppercase tracking-[0.14em] rounded-none flex items-center justify-center gap-1 sm:gap-1.5 hover:opacity-90 active:scale-[0.98] transition cursor-pointer whitespace-nowrap ${
              compact
                ? "px-2.5 py-1.5 text-[9.5px]"
                : "px-3.5 sm:px-5 lg:px-6 py-2 sm:py-2.5 text-[10px] sm:text-xs lg:text-[13px]"
            }`}
          >
            <span>
              {onlyAIRemaining
                ? "AI Winner"
                : isFinalRound
                ? "Standings"
                : "Next"}
            </span>
            <ArrowRight className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
          </button>
        ) : (
          <span
            className={`shrink-0 border font-bold uppercase tracking-wider rounded-none whitespace-nowrap ${
              compact ? "px-2 py-1 text-[9px]" : "px-3 py-1.5 text-[10px]"
            } ${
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
