"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Layers, X } from "lucide-react";
import { CharacterArt } from "./CharacterArt";
import { ATTRIBUTE_LIST, formatAttributeValue } from "@/data/characters";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { CharacterCard, Player } from "@/types/game";

interface MyDeckModalProps {
  open: boolean;
  player: Player | null;
  playedCard?: CharacterCard | null;
  onRefresh?: () => void;
  onClose: () => void;
}

interface OrderedEntry {
  key: string;
  order: number;
  card: CharacterCard;
  badge: "IN PLAY" | "NEXT" | "LAST" | null;
}

/**
 * Displays a single player's own cards in exact top-to-bottom play order.
 * Never exposes opponents' cards (server-redacted in online multiplayer).
 */
export function MyDeckModal({
  open,
  player,
  playedCard = null,
  onRefresh,
  onClose,
}: MyDeckModalProps) {
  const isDark = useSiteTheme() === "mono";
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const hiddenCount = player
    ? player.deck.filter((c) => c.code === "#??").length
    : 0;
  const totalCount = player
    ? player.deck.length + (playedCard && playedCard.code !== "#??" ? 1 : 0)
    : 0;

  useEffect(() => {
    if (!open || hiddenCount === 0 || !onRefresh) return;
    onRefresh();
  }, [open, hiddenCount, onRefresh]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const entries: OrderedEntry[] = (() => {
    if (!player) return [];
    const list: OrderedEntry[] = [];
    let order = 1;

    if (playedCard && playedCard.code !== "#??") {
      list.push({
        key: `played-${playedCard.id}`,
        order,
        card: playedCard,
        badge: "IN PLAY",
      });
      order += 1;
    }

    const visibleDeck = player.deck.filter((c) => c.code !== "#??");
    visibleDeck.forEach((card, idx) => {
      const isNext = idx === 0;
      const isLast = !isNext && idx === visibleDeck.length - 1 && visibleDeck.length > 1;
      list.push({
        key: `deck-${idx}-${card.id}`,
        order,
        card,
        badge: isNext ? "NEXT" : isLast ? "LAST" : null,
      });
      order += 1;
    });

    return list;
  })();

  const selectedEntry = entries.find((e) => e.key === selectedKey) ?? null;

  return (
    <AnimatePresence>
      {open && player && (
        <motion.div
          key="my-deck-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="absolute inset-0 z-[90] bg-transparent flex items-center justify-center p-2.5 sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-5xl max-h-[88%] flex flex-col border rounded-none shadow-[0_24px_60px_rgba(0,0,0,0.55)] overflow-hidden ${
              isDark
                ? "bg-[#0b1629]/97 border-[#d4af5e]/75"
                : "bg-[#fffef8]/98 border-[#b8923e]/75"
            }`}
          >
            {/* Header */}
            <div
              className={`shrink-0 flex items-center justify-between gap-3 px-3.5 sm:px-6 py-2.5 sm:py-3.5 border-b ${
                isDark ? "border-[#d4af5e]/35" : "border-[#b8923e]/35"
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Layers
                    className={`w-4 h-4 shrink-0 ${
                      isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"
                    }`}
                  />
                  <h2
                    style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
                    className={`text-sm sm:text-xl font-bold uppercase tracking-wider truncate ${
                      isDark ? "text-[#f0cf7b]" : "text-[#0f172a]"
                    }`}
                  >
                    {player.name}&apos;s Cards ({totalCount})
                  </h2>
                </div>
                <p
                  className={`text-[10px] sm:text-xs font-medium mt-0.5 ${
                    isDark ? "text-[#e8d9b0]/70" : "text-[#64748b]"
                  }`}
                >
                  Exact deck order (#1 plays first) • Tap any card to view stats
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedKey(null);
                  onClose();
                }}
                className={`shrink-0 p-1.5 sm:p-2 rounded-none cursor-pointer border transition-colors ${
                  isDark
                    ? "border-[#d4af5e] bg-[#091326] hover:bg-[#152646] text-[#f0cf7b]"
                    : "border-[#b8923e] bg-white hover:bg-[#f5edd8] text-[#0f172a]"
                }`}
                aria-label="Close my cards"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Optional selected card stats strip */}
            <AnimatePresence>
              {selectedEntry && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className={`shrink-0 overflow-hidden border-b ${
                    isDark
                      ? "bg-[#091326] border-[#d4af5e]/35"
                      : "bg-[#fef9e7] border-[#b8923e]/35"
                  }`}
                >
                  <div className="px-3.5 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums border rounded-none ${
                          isDark
                            ? "border-[#d4af5e] text-[#f0cf7b]"
                            : "border-[#8a6113] text-[#8a6113]"
                        }`}
                      >
                        #{selectedEntry.order}
                      </span>
                      <span
                        className={`text-xs sm:text-sm font-extrabold uppercase tracking-wide ${
                          isDark ? "text-[#f8fafc]" : "text-[#0f172a]"
                        }`}
                      >
                        {selectedEntry.card.name}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      {ATTRIBUTE_LIST.map((attr) => (
                        <div
                          key={attr.key}
                          className={`px-1.5 sm:px-2 py-0.5 border rounded-none text-[10px] flex items-center gap-1 ${
                            isDark
                              ? "border-white/15 bg-white/5 text-[#cbd5e1]"
                              : "border-[#cbd5e1] bg-white text-[#334155]"
                          }`}
                        >
                          <span className="font-bold uppercase text-[9px] opacity-75">
                            {attr.shortLabel}
                          </span>
                          <span
                            className={`font-black tabular-nums ${
                              isDark ? "text-[#f0cf7b]" : "text-[#0f172a]"
                            }`}
                          >
                            {formatAttributeValue(
                              attr.key,
                              selectedEntry.card.attributes[attr.key]
                            )}
                          </span>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setSelectedKey(null)}
                        className={`ml-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 cursor-pointer ${
                          isDark
                            ? "text-[#94a3b8] hover:text-[#f0cf7b]"
                            : "text-[#64748b] hover:text-[#0f172a]"
                        }`}
                      >
                        Hide
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Ordered Cards Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
              {hiddenCount > 0 && (
                <div
                  className={`mb-3 px-3 py-2 border rounded-none text-[11px] font-bold uppercase tracking-wider text-center ${
                    isDark
                      ? "border-[#d4af5e]/50 bg-[#091326] text-[#f0cf7b]"
                      : "border-[#b8923e]/50 bg-[#fef9e7] text-[#8a6113]"
                  }`}
                >
                  Syncing remaining {hiddenCount} card{hiddenCount === 1 ? "" : "s"}...
                </div>
              )}
              {entries.length === 0 && hiddenCount === 0 ? (
                <div
                  className={`py-12 text-center text-xs sm:text-sm font-bold uppercase tracking-widest ${
                    isDark ? "text-[#94a3b8]" : "text-[#64748b]"
                  }`}
                >
                  No cards remaining
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3">
                  {entries.map((entry) => {
                    const isSelected = selectedKey === entry.key;
                    const isHighlighted =
                      entry.badge === "IN PLAY" || entry.badge === "NEXT";

                    return (
                      <button
                        key={entry.key}
                        type="button"
                        onClick={() =>
                          setSelectedKey((prev) =>
                            prev === entry.key ? null : entry.key
                          )
                        }
                        style={{ backgroundColor: isDark ? "#0f1a2e" : "#ffffff" }}
                        className={`group relative border rounded-none overflow-hidden text-left transition-all cursor-pointer flex flex-col ${
                          isSelected
                            ? isDark
                              ? "border-[#f0cf7b] ring-1 ring-[#f0cf7b] shadow-[0_0_20px_rgba(240,207,123,0.3)]"
                              : "border-[#0f172a] ring-1 ring-[#0f172a] shadow-[0_8px_20px_rgba(15,23,42,0.18)]"
                            : isHighlighted
                              ? isDark
                                ? "border-[#d4af5e] shadow-[0_6px_18px_rgba(212,175,94,0.2)]"
                                : "border-[#b8923e] shadow-[0_6px_14px_rgba(184,146,62,0.2)]"
                              : isDark
                                ? "border-[#d4af5e]/40 hover:border-[#f0cf7b]/80"
                                : "border-[#cbd5e1] hover:border-[#8a6113]"
                        }`}
                      >
                        <div
                          className="h-[3px] w-full shrink-0"
                          style={{
                            backgroundColor: isHighlighted
                              ? "#e6be58"
                              : entry.card.themeColor,
                          }}
                        />

                        {/* Artwork with Order & Status Badges */}
                        <div
                          style={{
                            background: entry.card.artBg,
                            borderColor: isDark
                              ? "rgba(212,175,94,0.28)"
                              : "#e2e8f0",
                          }}
                          className="relative w-full aspect-[4/3] overflow-hidden border-b"
                        >
                          <CharacterArt
                            characterId={entry.card.id}
                            imageUrl={entry.card.imageUrl}
                            alt={entry.card.name}
                            className="w-full h-full transition-transform duration-200 group-hover:scale-[1.05]"
                          />

                          {/* Exact sequence number badge */}
                          <span
                            className={`absolute top-1 left-1 px-1.5 py-[1px] text-[9px] sm:text-[10px] font-black tabular-nums rounded-none border shadow-sm ${
                              isHighlighted
                                ? isDark
                                  ? "bg-[#f0cf7b] border-[#f0cf7b] text-[#091326]"
                                  : "bg-[#0f172a] border-[#0f172a] text-[#fef9e7]"
                                : isDark
                                  ? "bg-[#091326]/90 border-[#d4af5e]/60 text-[#f4e7c3]"
                                  : "bg-white/92 border-[#b8923e]/70 text-[#0f172a]"
                            }`}
                          >
                            #{entry.order}
                          </span>

                          {/* Status pill (IN PLAY / NEXT / LAST) */}
                          {entry.badge && (
                            <span
                              className={`absolute top-1 right-1 px-1 py-[1px] text-[8px] font-extrabold uppercase tracking-wider rounded-none border shadow-sm ${
                                entry.badge === "IN PLAY"
                                  ? "bg-[#16a34a] border-[#86efac] text-white"
                                  : entry.badge === "NEXT"
                                    ? isDark
                                      ? "bg-[#091326]/92 border-[#e6be58] text-[#fde047]"
                                      : "bg-[#fef9e7] border-[#8a6113] text-[#8a6113]"
                                    : isDark
                                      ? "bg-black/75 border-white/25 text-[#cbd5e1]"
                                      : "bg-white/90 border-[#94a3b8] text-[#475569]"
                              }`}
                            >
                              {entry.badge}
                            </span>
                          )}
                        </div>

                        {/* Centered card name */}
                        <div className="px-1.5 py-1.5 text-center">
                          <h3
                            className={`font-extrabold text-[10px] sm:text-xs truncate leading-tight ${
                              isDark ? "text-[#f4e7c3]" : "text-[#0f172a]"
                            }`}
                          >
                            {entry.card.name}
                          </h3>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
