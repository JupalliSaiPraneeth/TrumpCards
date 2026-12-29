"use client";

import { memo, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import gsap from "gsap";
import {
  Brain,
  Dumbbell,
  Gauge,
  Ruler,
  Scale,
  Sparkles,
  Wrench,
} from "lucide-react";
import { CharacterArt } from "./CharacterArt";
import { CardBackDesign } from "./CardBackDesign";
import { WinnerCrest } from "./WinnerCrest";
import {
  ATTRIBUTE_LIST,
  formatAttributeValue,
  normalizeAttributeValue,
} from "@/data/characters";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { AttributeKey, CharacterCard as CharacterCardType } from "@/types/game";

const ATTR_ICONS: Record<
  AttributeKey,
  React.ComponentType<{ className?: string; style?: React.CSSProperties }>
> = {
  strength: Dumbbell,
  height: Ruler,
  weight: Scale,
  speed: Gauge,
  intelligence: Brain,
  power: Sparkles,
  gadgets: Wrench,
};

interface CharacterCardProps {
  card: CharacterCardType;
  faceDown?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  highlightedAttribute?: AttributeKey | null;
  selectable?: boolean;
  onSelectAttribute?: (key: AttributeKey) => void;
  status?: "neutral" | "winner" | "loser" | "tie";
  showTagline?: boolean;
  hideStats?: boolean;
  focusSelectedStat?: boolean; // Show only the highlighted battle stat + centered name on reveal
  customWidth?: string; // Fluid viewport-adaptive width override
  customArtHeight?: string; // Fluid viewport-adaptive artwork height override
  className?: string;
}

/** Sharp-cornered (rounded-none) collectible card with /mobileblack.png in dark mode. */
export const CharacterCard = memo(function CharacterCard({
  card,
  faceDown = false,
  size = "md",
  highlightedAttribute = null,
  selectable = false,
  onSelectAttribute,
  status = "neutral",
  showTagline = true,
  hideStats = false,
  focusSelectedStat = false,
  customWidth,
  customArtHeight,
  className = "",
}: CharacterCardProps) {
  const theme = useSiteTheme();
  const isDark = theme === "mono";

  const isXSmall = size === "xs";
  const isSmall = size === "sm";
  const isLarge = size === "lg";
  const isRedacted = card.code === "#??";
  const effectiveFaceDown = faceDown || isRedacted;
  const nameRef = useRef<HTMLHeadingElement | null>(null);

  // Smooth GSAP reveal animation whenever a card flips face-up or swaps to a new character
  useLayoutEffect(() => {
    const el = nameRef.current;
    if (!el || effectiveFaceDown) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      gsap.set(el, { opacity: 1, y: 0, scale: 1 });
      return;
    }

    const tween = gsap.fromTo(
      el,
      { opacity: 0, y: 9, scale: 0.92, letterSpacing: "0.14em" },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        letterSpacing: isXSmall ? "0.03em" : isSmall ? "0.04em" : "0.05em",
        duration: 0.52,
        delay: 0.14,
        ease: "power3.out",
        clearProps: "transform,letterSpacing",
      }
    );

    return () => {
      tween.kill();
    };
  }, [effectiveFaceDown, card.id, isXSmall, isSmall]);

  const widthClass = isXSmall
    ? "w-full max-w-[136px] sm:max-w-[168px] lg:max-w-[192px]"
    : isSmall
      ? "w-full max-w-[156px] sm:w-[174px] lg:w-[192px]"
      : isLarge
        ? "w-[188px] sm:w-[242px] lg:w-[292px]"
        : "w-full max-w-[168px] sm:w-[216px] lg:w-[238px]";

  const showOnlyFocused = focusSelectedStat && Boolean(highlightedAttribute);
  const compactMode = hideStats || showOnlyFocused;

  const artHeightClass = compactMode
    ? isXSmall
      ? "h-[96px] sm:h-[136px] lg:h-[168px]"
      : isSmall
        ? "h-[116px] sm:h-[158px] lg:h-[176px]"
        : isLarge
          ? "h-[160px] sm:h-[222px] lg:h-[300px]"
          : "h-[134px] sm:h-[188px] lg:h-[218px]"
    : isXSmall
      ? "h-[82px] sm:h-[104px]"
      : isSmall
        ? "h-[104px] sm:h-[122px]"
        : isLarge
          ? "h-[152px] sm:h-[188px] lg:h-[212px]"
          : "h-[124px] sm:h-[152px] lg:h-[168px]";

  const borderClass =
    status === "winner"
      ? "border-2 border-[#e6be58] shadow-[0_0_32px_rgba(234,179,8,0.48),0_0_14px_rgba(34,197,94,0.28),0_14px_34px_rgba(0,0,0,0.5)]"
      : status === "tie"
        ? "border-2 border-[#f59e0b] shadow-[0_0_24px_rgba(245,158,11,0.34),0_10px_28px_rgba(0,0,0,0.36)]"
        : status === "loser"
          ? isDark
            ? "border border-[#d4af5e]/25 opacity-60 grayscale-[30%]"
            : "border border-[#e4e4e7] opacity-65 grayscale-[25%]"
          : isDark
            ? "border border-[#d4af5e]/60 shadow-[0_12px_30px_rgba(0,0,0,0.55)]"
            : "border border-[#d4d4d8] card-shadow hover:card-shadow-hover";

  return (
    <div
      style={customWidth ? { width: customWidth } : undefined}
      className={`perspective-1200 ${customWidth ? "max-w-full" : widthClass} ${className}`}
    >
      <motion.div
        animate={{
          rotateY: effectiveFaceDown ? 180 : 0,
        }}
        transition={{
          rotateY: { type: "spring", stiffness: 220, damping: 24, mass: 0.9 },
        }}
        className="relative w-full preserve-3d will-change-transform"
      >
        {/* FRONT FACE — keep 3D backface plane free of overflow-hidden / opacity / filter so WebKit & Chrome never bleed through */}
        <div
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(0deg) translateZ(1px)",
            visibility: isRedacted ? "hidden" : "visible",
          }}
          className="relative w-full backface-hidden rounded-none select-none"
          aria-hidden={effectiveFaceDown}
        >
          <div
            style={{ backgroundColor: isDark ? "#0a1120" : "#ffffff" }}
            className={`relative w-full rounded-none overflow-hidden transition-shadow ${
              isXSmall ? "p-1 sm:p-2" : "p-1.5 sm:p-2.5"
            } ${borderClass}`}
          >
          {/* Dark mode card background image (/public/mobileblack-clean.png) */}
          {isDark && (
            <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
              <Image
                src="/mobileblack-clean.png"
                alt=""
                fill
                sizes="320px"
                className="object-cover object-center"
                draggable={false}
              />
              {/* Subtle dark veil so character name & all 7 attributes stay razor-sharp */}
              <div className="absolute inset-0 bg-[#070d1a]/52" />
            </div>
          )}

          {/* Foreground content */}
          <div className="relative z-10">
            {/* Sharp-edged Artwork Frame (never render artwork for server-redacted hidden cards) */}
            <div
              style={{
                background: card.artBg,
                borderColor: isDark ? "rgba(212,175,94,0.45)" : "#e4e4e7",
                ...(customArtHeight ? { height: customArtHeight } : {}),
              }}
              className={`relative w-full ${customArtHeight ? "" : artHeightClass} border rounded-none overflow-hidden`}
            >
              {!isRedacted && (
                <CharacterArt
                  key={card.id}
                  characterId={card.id}
                  imageUrl={card.imageUrl}
                  alt={card.name}
                  className="w-full h-full"
                />
              )}

              {/* Focused reveal stat strip overlaid inside the artwork frame so card size NEVER changes on reveal */}
              {!isRedacted && showOnlyFocused && highlightedAttribute && (() => {
                const attr = ATTRIBUTE_LIST.find((a) => a.key === highlightedAttribute)!;
                const rawVal = card.attributes[attr.key];
                const isWinCard = status === "winner";
                return (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    style={{
                      borderColor: isWinCard
                        ? "#e6be58"
                        : isDark
                          ? "rgba(212,175,94,0.45)"
                          : "rgba(15,23,42,0.22)",
                      backgroundColor: isWinCard
                        ? isDark
                          ? "rgba(26,20,6,0.90)"
                          : "rgba(15,23,42,0.90)"
                        : isDark
                          ? "rgba(9,17,32,0.84)"
                          : "rgba(255,255,255,0.90)",
                    }}
                    className={`absolute inset-x-0 bottom-0 z-10 border-t flex items-center justify-between gap-1 backdrop-blur-[4px] ${
                      isXSmall ? "px-1.5 py-[2px]" : "px-2 sm:px-3 py-1 sm:py-1.5"
                    }`}
                  >
                    <span
                      style={{
                        color: isWinCard ? "#fde68a" : isDark ? "#cbd5e1" : "#334155",
                      }}
                      className={`min-w-0 font-bold uppercase tracking-[0.06em] truncate leading-tight ${
                        isXSmall ? "text-[8px] sm:text-[9px]" : "text-[9px] sm:text-[10px]"
                      }`}
                    >
                      {isXSmall || isSmall ? attr.shortLabel : attr.label}
                    </span>
                    <span
                      style={{
                        color: isWinCard ? "#fff6c2" : isDark ? "#f8fafc" : "#0f172a",
                      }}
                      className={`font-black tabular-nums shrink-0 whitespace-nowrap leading-tight ${
                        isXSmall ? "text-[10px] sm:text-[11px]" : "text-xs sm:text-sm lg:text-base"
                      }`}
                    >
                      {formatAttributeValue(attr.key, rawVal)}
                    </span>
                  </motion.div>
                );
              })()}
            </div>

            {/* Clean Nameplate — larger Cinzel title with smooth GSAP reveal when flipped */}
            <div
              style={{
                borderColor: isDark ? "rgba(212,175,94,0.3)" : "#e4e4e7",
              }}
              className={
                compactMode
                  ? isXSmall
                    ? "pt-1.5 pb-1 text-center overflow-hidden"
                    : "pt-2 sm:pt-3 pb-1 sm:pb-2 text-center overflow-hidden"
                  : "pt-1.5 pb-1 border-b overflow-hidden"
              }
            >
              <h3
                ref={nameRef}
                style={{
                  color: isDark ? "#f7eccb" : "#18181b",
                  fontFamily: compactMode
                    ? "var(--font-cinzel), Georgia, serif"
                    : undefined,
                }}
                className={`font-extrabold truncate leading-tight will-change-transform ${
                  compactMode
                    ? isXSmall
                      ? "text-[11px] sm:text-sm lg:text-[15px] tracking-[0.03em]"
                      : isSmall
                        ? "text-[12px] sm:text-base lg:text-[17px] tracking-[0.04em]"
                        : "text-base sm:text-xl lg:text-2xl tracking-[0.05em]"
                    : isXSmall || isSmall
                      ? "text-[13px]"
                      : isLarge
                        ? "text-lg sm:text-xl"
                        : "text-[15px]"
                }`}
              >
                {card.name}
              </h3>
            </div>

            {/* Hairline-ruled 7 Attributes Table (hidden when paired with Select Category or reveal focus) */}
            {!compactMode && (
              <div className="mt-1">
              {ATTRIBUTE_LIST.map((attr, idx) => {
                const Icon = ATTR_ICONS[attr.key];
                const rawVal = card.attributes[attr.key];
                const norm = normalizeAttributeValue(attr.key, rawVal);
                const isHighlighted = highlightedAttribute === attr.key;
                const RowTag = selectable ? "button" : "div";

                return (
                  <RowTag
                    key={attr.key}
                    {...(selectable
                      ? {
                        type: "button" as const,
                        onClick: () => onSelectAttribute?.(attr.key),
                      }
                      : {})}
                    style={{
                      borderTop:
                        idx > 0
                          ? `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "#f4f4f5"}`
                          : undefined,
                      backgroundColor: isHighlighted
                        ? isDark
                          ? "rgba(212,175,94,0.24)"
                          : "#18181b"
                        : undefined,
                      color: isHighlighted
                        ? "#fde047"
                        : isDark
                          ? "#f1f5f9"
                          : "#18181b",
                    }}
                    className={`w-full flex items-center gap-1.5 px-1.5 ${isSmall ? "py-[3px]" : "py-[4px]"
                      } text-left rounded-none transition-colors ${isHighlighted && isDark ? "border border-[#d4af5e]/70" : ""
                      } ${selectable && !isHighlighted
                        ? isDark
                          ? "hover:bg-white/10 cursor-pointer"
                          : "hover:bg-[#f4f4f5] cursor-pointer"
                        : ""
                      }`}
                  >
                    <Icon
                      className={`shrink-0 ${isSmall ? "w-3 h-3" : "w-3.5 h-3.5"}`}
                      style={{
                        color: isHighlighted
                          ? "#fde047"
                          : isDark
                            ? "#c8b991"
                            : "#71717a",
                      }}
                    />
                    <span
                      className={`font-bold truncate ${isSmall ? "text-[10px] w-8" : "text-[11px] flex-1"
                        }`}
                    >
                      {isSmall ? attr.shortLabel : attr.label}
                    </span>

                    {!isSmall && (
                      <div
                        className="w-12 h-[3px] shrink-0 rounded-none"
                        style={{
                          backgroundColor: isHighlighted
                            ? "rgba(253,224,71,0.28)"
                            : isDark
                              ? "rgba(255,255,255,0.16)"
                              : "#e4e4e7",
                        }}
                      >
                        <div
                          className="h-full rounded-none"
                          style={{
                            width: `${norm}%`,
                            backgroundColor: isHighlighted ? "#fde047" : attr.color,
                          }}
                        />
                      </div>
                    )}

                    <span
                      className={`font-extrabold tabular-nums text-right shrink-0 ${isSmall ? "text-[10px] flex-1" : "text-[11px] min-w-[46px]"
                        }`}
                      style={{
                        color: isHighlighted
                          ? "#fde047"
                          : isDark
                            ? "#fff6d8"
                            : "#18181b",
                      }}
                    >
                      {formatAttributeValue(attr.key, rawVal)}
                    </span>
                  </RowTag>
                );
              })}
            </div>
            )}

            {!compactMode && showTagline && isLarge && (
              <p
                style={{
                  color: isDark ? "rgba(232,217,176,0.72)" : "#71717a",
                  borderColor: isDark ? "rgba(255,255,255,0.1)" : "#f4f4f5",
                }}
                className="mt-1.5 pt-1.5 border-t text-[10px] truncate"
              >
                {card.tagline}
              </p>
            )}
          </div>
          </div>
        </div>

        {/* BACK FACE — /public/backsidecard.jpeg, zero border-radius */}
        <div
          style={{
            backgroundColor: isDark ? "#0d1628" : "#ffffff",
            borderColor: isDark ? "rgba(212,175,94,0.6)" : "#d4d4d8",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg) translateZ(1px)",
          }}
          className="absolute inset-0 backface-hidden rounded-none border card-shadow p-[6px]"
          aria-hidden={!effectiveFaceDown}
        >
          <CardBackDesign compact={isSmall} />
        </div>

        {/* Animated roundwin.png / Tie Crest raised in front of the front face in 3D space */}
        {(status === "winner" || status === "tie") && !effectiveFaceDown && (
          <div
            style={{
              transform: "translateZ(4px)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
            }}
            className="pointer-events-none absolute inset-0 z-30 backface-hidden"
          >
            {status === "winner" ? (
              <WinnerCrest variant="winner" size="card" />
            ) : (
              <WinnerCrest variant="tie" />
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
});
