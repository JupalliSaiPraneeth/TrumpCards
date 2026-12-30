"use client";

import { motion } from "framer-motion";
import {
  Brain,
  Dumbbell,
  Gauge,
  Ruler,
  Scale,
  Sparkles,
  Wrench,
} from "lucide-react";
import { ATTRIBUTE_LIST, formatAttributeValue } from "@/data/characters";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { AttributeKey, CharacterCard } from "@/types/game";

const ATTR_ICONS: Record<AttributeKey, React.ComponentType<{ className?: string }>> = {
  strength: Dumbbell,
  height: Ruler,
  weight: Scale,
  speed: Gauge,
  intelligence: Brain,
  power: Sparkles,
  gadgets: Wrench,
};

interface CategorySelectorProps {
  card: CharacterCard;
  disabled?: boolean;
  statusBadge?: string;
  layout?: "panel" | "bar" | "duel";
  compact?: boolean;
  onSelect: (key: AttributeKey) => void;
}

/**
 * Theme-aware monochrome esports category selector:
 * Orbitron display header, crisp "YOUR TURN" pill, monochrome icons, no color bars.
 * - layout="panel": standard vertical panel (3–6 player matches)
 * - layout="bar": compact translucent horizontal bar beneath cards
 * - layout="duel": full-height center column for 2-player mobile landscape duels
 */
export function CategorySelector({
  card,
  disabled = false,
  statusBadge,
  layout = "panel",
  compact = false,
  onSelect,
}: CategorySelectorProps) {
  const isDark = useSiteTheme() === "mono";
  const badgeText = statusBadge ?? (disabled ? "Locked" : "Your Turn");

  if (layout === "duel") {
    return (
      <div
        className={`relative w-full h-full border rounded-none px-2 py-1.5 backdrop-blur-[4px] flex flex-col justify-between transition-colors ${
          isDark
            ? "bg-[#070b14]/78 border-[#d4af5e]/60 shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
            : "bg-white/74 border-[#9c7426]/55 shadow-[0_8px_22px_rgba(15,23,42,0.12)]"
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

        {/* Compact Header */}
        <div
          className={`shrink-0 flex items-center gap-1 pb-1 mb-1 border-b ${
            disabled ? "justify-center" : "justify-between"
          } ${isDark ? "border-[#d4af5e]/25" : "border-[#9c7426]/25"}`}
        >
          {!disabled && (
            <h3
              style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
              className={`text-[8px] font-bold uppercase tracking-[0.06em] truncate ${
                isDark ? "text-[#f7eccb]" : "text-[#0f172a]"
              }`}
            >
              Category
            </h3>
          )}
          <span
            style={
              disabled
                ? undefined
                : isDark
                  ? { backgroundColor: "#f0cf7b", color: "#091326" }
                  : { backgroundColor: "#0f172a", color: "#fef9e7" }
            }
            className={`shrink-0 px-1.5 py-[1px] rounded-full text-[7px] font-extrabold uppercase tracking-[0.06em] leading-tight truncate max-w-[120px] ${
              disabled
                ? isDark
                  ? "bg-white/10 text-[#cbd5e1] border border-[#d4af5e]/35"
                  : "bg-[#f1f5f9] text-[#475569] border border-[#9c7426]/35"
                : ""
            }`}
          >
            {badgeText}
          </span>
        </div>

        {/* 7 Full-Width Adaptive Rows (zero scroll, zero truncation in normal & fullscreen) */}
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-[3px]">
          {ATTRIBUTE_LIST.map((attr) => {
            const Icon = ATTR_ICONS[attr.key];
            const value = card.attributes[attr.key];

            return (
              <motion.button
                key={attr.key}
                type="button"
                disabled={disabled}
                whileTap={disabled ? {} : { scale: 0.97 }}
                onClick={disabled ? undefined : () => onSelect(attr.key)}
                className={`flex-1 min-h-0 w-full flex items-center justify-between gap-1 px-2 border rounded-none text-left transition-colors ${
                  disabled ? "cursor-not-allowed opacity-75" : "cursor-pointer"
                } ${
                  isDark
                    ? disabled
                      ? "border-[#d4af5e]/22 bg-black/28"
                      : "border-[#d4af5e]/30 hover:border-[#f0cf7b] bg-black/38 active:bg-[#d4af5e]/22"
                    : disabled
                      ? "border-[#9c7426]/24 bg-white/45"
                      : "border-[#9c7426]/35 hover:border-[#0f172a] bg-white/60 active:bg-white/95"
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Icon
                    className={`w-2.5 h-2.5 shrink-0 ${
                      isDark ? "text-[#f0cf7b]/85" : "text-[#8a6113]"
                    }`}
                  />
                  <span
                    className={`text-[9px] font-bold uppercase tracking-[0.04em] truncate leading-none ${
                      isDark ? "text-[#e2e8f0]" : "text-[#1e293b]"
                    }`}
                  >
                    {attr.label}
                  </span>
                </span>
                <span
                  className={`text-[10px] font-black tabular-nums shrink-0 whitespace-nowrap leading-none ${
                    isDark ? "text-[#fff6d6]" : "text-[#0f172a]"
                  }`}
                >
                  {formatAttributeValue(attr.key, value)}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    );
  }

  if (layout === "bar") {
    return (
      <div
        className={`w-full max-w-4xl lg:max-w-[1060px] mx-auto border rounded-none backdrop-blur-[3px] transition-colors ${
          compact ? "px-1.5 py-1" : "p-1.5 sm:p-2 lg:px-4 lg:py-3.5"
        } ${
          isDark
            ? "bg-black/38 border-[#d4af5e]/55"
            : "bg-white/42 border-[#9c7426]/50"
        }`}
      >
        <div
          className={`flex items-center gap-2 ${
            disabled ? "justify-end" : "justify-between"
          } ${compact ? "mb-0.5" : "mb-1 sm:mb-1.5 lg:mb-2.5"}`}
        >
          {!disabled && (
            <h3
              style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
              className={`font-bold uppercase tracking-[0.08em] ${
                compact
                  ? "text-[8px] leading-tight"
                  : "text-[9px] sm:text-[11px] lg:text-[13px]"
              } ${isDark ? "text-[#f7eccb]" : "text-[#0f172a]"}`}
            >
              Select Category
            </h3>
          )}
          <span
            style={
              disabled
                ? undefined
                : isDark
                  ? { backgroundColor: "#f0cf7b", color: "#091326" }
                  : { backgroundColor: "#0f172a", color: "#fef9e7" }
            }
            className={`shrink-0 rounded-full font-extrabold uppercase tracking-[0.08em] truncate max-w-[200px] ${
              compact
                ? "px-1.5 py-[1px] text-[7px] leading-tight"
                : "px-2 py-0.5 lg:px-3 lg:py-1 text-[8px] sm:text-[9px] lg:text-[10px]"
            } ${
              disabled
                ? isDark
                  ? "bg-white/10 text-[#cbd5e1] border border-[#d4af5e]/35"
                  : "bg-[#f1f5f9] text-[#475569] border border-[#9c7426]/35"
                : ""
            }`}
          >
            {badgeText}
          </span>
        </div>

        <div
          className={`grid grid-cols-7 ${
            compact ? "gap-1" : "gap-1 sm:gap-1.5 lg:gap-2.5"
          }`}
        >
          {ATTRIBUTE_LIST.map((attr) => {
            const value = card.attributes[attr.key];

            return (
              <motion.button
                key={attr.key}
                type="button"
                disabled={disabled}
                whileHover={disabled ? {} : { y: -1, scale: 1.02 }}
                whileTap={disabled ? {} : { scale: 0.97 }}
                onClick={disabled ? undefined : () => onSelect(attr.key)}
                className={`group flex flex-col items-center justify-center border rounded-none text-center transition-colors min-w-0 ${
                  disabled ? "cursor-not-allowed opacity-75" : "cursor-pointer"
                } ${
                  compact
                    ? "gap-0 px-0.5 py-1"
                    : "gap-0.5 lg:gap-1 px-1 sm:px-1.5 lg:px-2.5 py-1 sm:py-1.5 lg:py-3"
                } ${
                  isDark
                    ? disabled
                      ? "border-[#d4af5e]/22 bg-black/28"
                      : "border-[#d4af5e]/35 hover:border-[#f0cf7b] bg-black/40 hover:bg-[#d4af5e]/20"
                    : disabled
                      ? "border-[#9c7426]/24 bg-white/38"
                      : "border-[#9c7426]/40 hover:border-[#0f172a] bg-white/50 hover:bg-white/80"
                }`}
              >
                <span
                  className={`font-bold uppercase truncate max-w-full ${
                    compact
                      ? "text-[7px] leading-tight tracking-[0.01em]"
                      : "text-[7px] sm:text-[9px] lg:text-[11px] tracking-[0.02em] sm:tracking-[0.05em]"
                  } ${isDark ? "text-[#e2e8f0]" : "text-[#334155]"}`}
                >
                  {attr.label}
                </span>

                <span
                  className={`font-extrabold tabular-nums whitespace-nowrap ${
                    compact
                      ? "text-[9px] leading-tight"
                      : "text-[9px] sm:text-[11px] lg:text-[15px]"
                  } ${isDark ? "text-[#ffffff]" : "text-[#0f172a]"}`}
                >
                  {formatAttributeValue(attr.key, value)}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`border rounded-none p-2.5 sm:p-4 lg:p-5 w-full max-w-[350px] sm:max-w-sm backdrop-blur-md transition-colors ${
        isDark
          ? "bg-[#151821] border-[#2d3240] shadow-[0_24px_56px_rgba(0,0,0,0.6)]"
          : "bg-white/95 border-[#cbd5e1] shadow-[0_18px_44px_rgba(15,23,42,0.14)]"
      }`}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between gap-2 pb-2 sm:pb-3.5 mb-2 sm:mb-3.5 border-b ${
          isDark ? "border-[#262b38]" : "border-[#e2e8f0]"
        }`}
      >
        <h3
          style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
          className={`text-[11px] sm:text-sm lg:text-[15px] font-bold uppercase tracking-[0.06em] ${
            isDark ? "text-[#ffffff]" : "text-[#0f172a]"
          }`}
        >
          Select Category
        </h3>
        <span
          style={
            isDark
              ? { backgroundColor: "#ffffff", color: "#11131a" }
              : { backgroundColor: "#0f172a", color: "#ffffff" }
          }
          className="shrink-0 px-2.5 sm:px-3.5 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-extrabold uppercase tracking-[0.08em]"
        >
          Your Turn
        </span>
      </div>

      {/* 2-col compact grid on mobile (4 rows, zero scroll!), 1-col stack on sm+ */}
      <div className="grid grid-cols-2 sm:grid-cols-1 gap-1.5 sm:gap-2">
        {ATTRIBUTE_LIST.map((attr, idx) => {
          const Icon = ATTR_ICONS[attr.key];
          const value = card.attributes[attr.key];
          const isLastOdd = idx === ATTRIBUTE_LIST.length - 1;

          return (
            <motion.button
              key={attr.key}
              type="button"
              disabled={disabled}
              whileHover={disabled ? {} : { scale: 1.015 }}
              whileTap={disabled ? {} : { scale: 0.985 }}
              onClick={() => onSelect(attr.key)}
              className={`group flex items-center justify-between gap-1.5 sm:gap-3 px-2.5 sm:px-4 py-2 sm:py-2.5 lg:py-3 border rounded-none text-left transition-colors cursor-pointer disabled:opacity-50 ${
                isLastOdd ? "col-span-2 sm:col-span-1" : ""
              } ${
                isDark
                  ? "border-[#303647] hover:border-[#94a3b8] bg-[#1b1f2a] hover:bg-[#232836]"
                  : "border-[#cbd5e1] hover:border-[#0f172a] bg-[#f8fafc] hover:bg-[#eef2f6]"
              }`}
            >
              <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
                <Icon
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-colors ${
                    isDark
                      ? "text-[#cbd5e1] group-hover:text-[#ffffff]"
                      : "text-[#475569] group-hover:text-[#0f172a]"
                  }`}
                />
                <span
                  className={`text-[10px] sm:text-xs lg:text-[13px] font-semibold uppercase tracking-[0.04em] sm:tracking-[0.08em] truncate transition-colors ${
                    isDark
                      ? "text-[#e2e8f0] group-hover:text-[#ffffff]"
                      : "text-[#1e293b] group-hover:text-[#0f172a]"
                  }`}
                >
                  <span className="sm:hidden">{isLastOdd ? attr.label : attr.shortLabel}</span>
                  <span className="hidden sm:inline">{attr.label}</span>
                </span>
              </div>

              <span
                className={`text-[11px] sm:text-sm font-extrabold tabular-nums shrink-0 ${
                  isDark ? "text-[#ffffff]" : "text-[#0f172a]"
                }`}
              >
                {formatAttributeValue(attr.key, value)}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
