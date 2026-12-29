"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import gsap from "gsap";
import { CharacterArt } from "./CharacterArt";
import {
  ATTRIBUTE_LIST,
  CHARACTER_CARDS,
  formatAttributeValue,
  normalizeAttributeValue,
} from "@/data/characters";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { CharacterCard } from "@/types/game";

interface DeckGalleryModalProps {
  open: boolean;
  onClose: () => void;
}

interface ActivePreview {
  card: CharacterCard;
  mode: "hover" | "modal";
  left: number;
  top: number;
  side: "left" | "right";
}

const PREVIEW_WIDTH = 368;
const PREVIEW_EST_HEIGHT = 486;
const PREVIEW_GAP = 18;

// Smooth symmetric fluffy cloud silhouette (kept strictly inside 0..1 for objectBoundingBox clipPath)
const CLOUD_CLIP_PATH =
  "M 0.17 0.88 C 0.06 0.88 0.01 0.76 0.06 0.64 C 0.01 0.52 0.04 0.36 0.15 0.31 C 0.15 0.17 0.26 0.07 0.38 0.10 C 0.44 0.01 0.59 0.01 0.65 0.10 C 0.77 0.07 0.88 0.17 0.88 0.31 C 0.97 0.36 0.99 0.52 0.94 0.64 C 0.99 0.76 0.93 0.88 0.83 0.88 C 0.77 0.95 0.64 0.96 0.57 0.90 C 0.49 0.97 0.36 0.96 0.30 0.90 C 0.24 0.95 0.19 0.93 0.17 0.88 Z";

const SPARKLE_SPOTS = [
  { top: "6%", left: "10%", size: 14, color: "#fde047", delay: 0 },
  { top: "2%", left: "78%", size: 12, color: "#ffffff", delay: 0.18 },
  { top: "24%", left: "93%", size: 15, color: "#facc15", delay: 0.34 },
  { top: "40%", left: "1%", size: 11, color: "#7dd3fc", delay: 0.5 },
  { top: "86%", left: "89%", size: 13, color: "#fde047", delay: 0.24 },
];

function canUseDesktopHover(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(min-width: 1024px)").matches &&
    window.matchMedia("(hover: hover)").matches
  );
}

/**
 * Sharp-edged royal Character Deck gallery with smooth GSAP wave reveal,
 * desktop GSAP cloud hover showcase, and mobile/tablet tap-to-reveal cloud modal.
 */
export function DeckGalleryModal({ open, onClose }: DeckGalleryModalProps) {
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);
  const isDark = useSiteTheme() === "mono";
  const [preview, setPreview] = useState<ActivePreview | null>(null);

  const handleClose = useCallback(() => {
    setPreview(null);
    onClose();
  }, [onClose]);

  const handleCardEnter = useCallback(
    (card: CharacterCard, el: HTMLElement) => {
      if (!canUseDesktopHover()) return;
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const fitsRight = rect.right + PREVIEW_GAP + PREVIEW_WIDTH <= vw - 14;
      const side: "left" | "right" = fitsRight ? "right" : "left";
      const rawLeft = fitsRight
        ? rect.right + PREVIEW_GAP
        : rect.left - PREVIEW_GAP - PREVIEW_WIDTH;
      const left = Math.max(14, Math.min(rawLeft, vw - PREVIEW_WIDTH - 14));

      const rawTop = rect.top + rect.height / 2 - PREVIEW_EST_HEIGHT / 2;
      const top = Math.max(16, Math.min(rawTop, vh - PREVIEW_EST_HEIGHT - 16));

      setPreview({ card, mode: "hover", left, top, side });
    },
    []
  );

  const handleCardClick = useCallback((card: CharacterCard) => {
    if (canUseDesktopHover()) return;
    setPreview({ card, mode: "modal", left: 0, top: 0, side: "right" });
  }, []);

  // Modal open wave reveal
  useLayoutEffect(() => {
    if (!open || !backdropRef.current || !panelRef.current) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      if (prefersReduced) return;

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      gsap.set(backdropRef.current, { opacity: 0 });
      gsap.set(panelRef.current, { opacity: 0, y: 28, scale: 0.94 });
      gsap.set(".deck-header-text", { opacity: 0, x: -18 });
      gsap.set(".deck-divider", { scaleX: 0, transformOrigin: "left center" });
      gsap.set(".deck-close-btn", { opacity: 0, scale: 0.7, rotate: -45 });
      gsap.set(".deck-card", {
        opacity: 0,
        y: 36,
        scale: 0.88,
        rotateX: 16,
        transformPerspective: 800,
      });

      tl.to(backdropRef.current, { opacity: 1, duration: 0.32, ease: "power2.out" })
        .to(
          panelRef.current,
          { opacity: 1, y: 0, scale: 1, duration: 0.48, ease: "expo.out" },
          0.04
        )
        .to(
          ".deck-header-text",
          { opacity: 1, x: 0, duration: 0.45, stagger: 0.06 },
          0.16
        )
        .to(
          ".deck-close-btn",
          { opacity: 1, scale: 1, rotate: 0, duration: 0.4, ease: "back.out(1.6)" },
          0.2
        )
        .to(
          ".deck-divider",
          { scaleX: 1, duration: 0.65, ease: "power3.inOut" },
          0.18
        )
        .to(
          ".deck-card",
          {
            opacity: 1,
            y: 0,
            scale: 1,
            rotateX: 0,
            duration: 0.58,
            ease: "power3.out",
            clearProps: "transform",
            stagger: {
              amount: 0.72,
              grid: "auto",
              from: "start",
            },
          },
          0.22
        );
    }, backdropRef);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      ctx.revert();
    };
  }, [open, handleClose]);

  // Cinematic bouncy cloud GSAP animation for hover (desktop) & tap modal (mobile/tablet)
  const activeCardId = preview?.card.id ?? null;
  const activeMode = preview?.mode ?? "hover";
  const activeSide = preview?.side ?? "right";

  useLayoutEffect(() => {
    if (!activeCardId || !previewRef.current) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      if (prefersReduced) return;

      const xOffset =
        activeMode === "modal" ? 0 : activeSide === "right" ? -24 : 24;
      const tl = gsap.timeline({ defaults: { ease: "back.out(1.6)" } });

      gsap.set(previewRef.current, {
        opacity: 0,
        x: xOffset,
        y: activeMode === "modal" ? 18 : 12,
        scale: activeMode === "modal" ? 0.84 : 0.78,
        rotate: activeMode === "modal" ? 0 : activeSide === "right" ? -3 : 3,
      });
      gsap.set(".preview-cloud-stage", { scale: 0.9, y: 8 });
      gsap.set(".preview-art-zoom", { scale: 1.14 });
      gsap.set(".preview-sheen", { xPercent: -130, opacity: 0.85 });
      gsap.set(".preview-title", { opacity: 0, y: 8, scale: 0.92 });
      gsap.set(".preview-sparkle", { opacity: 0, scale: 0, rotate: -45 });
      gsap.set(".preview-puff", { opacity: 0, scale: 0 });
      gsap.set(".preview-thought-dot", { opacity: 0, scale: 0 });
      gsap.set(".preview-stat-row", { opacity: 0, x: -8 });
      gsap.set(".preview-stat-bar", { scaleX: 0, transformOrigin: "left center" });
      gsap.set(".preview-stat-dot", { opacity: 0, scale: 0 });

      if (activeMode === "modal" && scrimRef.current) {
        gsap.set(scrimRef.current, { opacity: 0 });
        tl.to(scrimRef.current, { opacity: 1, duration: 0.28, ease: "power2.out" }, 0);
      }

      tl.to(previewRef.current, {
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
        rotate: 0,
        duration: 0.44,
        ease: "back.out(1.65)",
      })
        .to(
          ".preview-thought-dot",
          {
            opacity: 1,
            scale: 1,
            duration: 0.3,
            stagger: 0.06,
            ease: "back.out(2.2)",
          },
          0.02
        )
        .to(
          ".preview-cloud-stage",
          { scale: 1, y: 0, duration: 0.48, ease: "elastic.out(1, 0.65)" },
          0.04
        )
        .to(
          ".preview-art-zoom",
          { scale: 1, duration: 0.75, ease: "power3.out" },
          0.05
        )
        .to(
          ".preview-sheen",
          { xPercent: 165, opacity: 0, duration: 0.82, ease: "power2.inOut" },
          0.1
        )
        .to(
          ".preview-title",
          { opacity: 1, y: 0, scale: 1, duration: 0.34, stagger: 0.045, ease: "back.out(1.5)" },
          0.1
        )
        .to(
          ".preview-puff",
          { opacity: 1, scale: 1, duration: 0.4, stagger: 0.07, ease: "back.out(2)" },
          0.12
        )
        .to(
          ".preview-sparkle",
          { opacity: 1, scale: 1, rotate: 0, duration: 0.35, stagger: 0.05, ease: "back.out(2.4)" },
          0.14
        )
        .to(
          ".preview-stat-row",
          {
            opacity: 1,
            x: 0,
            duration: 0.32,
            stagger: 0.04,
            ease: "power3.out",
          },
          0.12
        )
        .to(
          ".preview-stat-bar",
          {
            scaleX: 1,
            duration: 0.72,
            stagger: 0.045,
            ease: "power4.out",
          },
          0.16
        )
        .to(
          ".preview-stat-dot",
          {
            opacity: 1,
            scale: 1,
            duration: 0.28,
            stagger: 0.045,
            ease: "back.out(2)",
          },
          0.42
        );

      // Gentle joyful floating bob on the cloud portrait
      gsap.to(".preview-cloud-float", {
        y: -5,
        duration: 2.1,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: 0.45,
      });

      // Playful twinkling loop on surrounding stars
      gsap.to(".preview-sparkle", {
        scale: 1.32,
        rotate: 18,
        opacity: 0.88,
        duration: 1.15,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: { each: 0.22, from: "random" },
        delay: 0.45,
      });

      // Soft drifting mini side cloud puffs
      gsap.to(".preview-puff-left", {
        x: -4,
        y: -3,
        duration: 2.4,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to(".preview-puff-right", {
        x: 4,
        y: -4,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, previewRef);

    return () => ctx.revert();
  }, [activeCardId, activeMode, activeSide]);

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      onClick={handleClose}
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-[4px] flex items-center justify-center p-3 sm:p-6"
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        onScroll={() => setPreview((cur) => (cur?.mode === "hover" ? null : cur))}
        className={`relative w-full max-w-6xl max-h-[88vh] overflow-y-auto border p-4 sm:p-7 rounded-none shadow-[0_24px_60px_rgba(0,0,0,0.45)] ${
          isDark
            ? "bg-[#0b1629] border-[#d4af5e]/75"
            : "bg-[#fffef8] border-[#b8923e]/75"
        }`}
      >
        {/* Header */}
        <div className="relative flex items-center justify-between mb-5 pb-3.5">
          <div>
            <h2
              style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
              className={`deck-header-text text-lg sm:text-2xl font-bold uppercase tracking-wider ${
                isDark ? "text-[#f0cf7b]" : "text-[#0f172a]"
              }`}
            >
              Character Deck ({CHARACTER_CARDS.length})
            </h2>
            <p
              className={`deck-header-text text-xs font-medium mt-0.5 ${
                isDark ? "text-[#e8d9b0]/75" : "text-[#64748b]"
              }`}
            >
              Sharp-edged collectible cards with balanced attributes
              <span className="hidden lg:inline"> • Hover any card to inspect stats</span>
              <span className="lg:hidden"> • Tap any card to inspect stats</span>
            </p>
          </div>
          <button
            onClick={handleClose}
            className={`deck-close-btn p-2 rounded-none cursor-pointer border transition-colors ${
              isDark
                ? "border-[#d4af5e] bg-[#091326] hover:bg-[#152646] text-[#f0cf7b]"
                : "border-[#b8923e] bg-white hover:bg-[#f5edd8] text-[#0f172a]"
            }`}
            aria-label="Close deck view"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Animated gold hairline divider */}
          <div className="deck-divider absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-[#d4af5e] via-[#f4e0a0] to-[#d4af5e]/20" />
        </div>

        {/* Clean Portrait Grid (image + name only; stationary outer wrapper prevents hover jitter) */}
        <div
          onMouseLeave={() => setPreview((cur) => (cur?.mode === "hover" ? null : cur))}
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4"
        >
          {CHARACTER_CARDS.map((card) => {
            const isHighlighted = preview?.card.id === card.id;
            return (
              <div
                key={card.id}
                role="button"
                tabIndex={0}
                onMouseEnter={(e) => handleCardEnter(card, e.currentTarget)}
                onClick={() => handleCardClick(card)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleCardClick(card);
                  }
                }}
                aria-label={`Inspect ${card.name} stats`}
                className="deck-card group cursor-pointer lg:cursor-default focus:outline-none"
              >
                <div
                  style={{ backgroundColor: isDark ? "#0f1a2e" : "#ffffff" }}
                  className={`border rounded-none overflow-hidden group-hover:-translate-y-1 active:scale-[0.98] transition-[transform,border-color,box-shadow] duration-200 ease-out flex flex-col ${
                    isHighlighted
                      ? isDark
                        ? "border-[#f0cf7b] shadow-[0_0_24px_rgba(240,207,123,0.38),0_12px_28px_rgba(0,0,0,0.55)]"
                        : "border-[#8a6113] shadow-[0_0_22px_rgba(184,146,62,0.32),0_12px_24px_rgba(15,23,42,0.16)]"
                      : isDark
                        ? "border-[#d4af5e]/60 group-hover:border-[#f0cf7b] shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
                        : "border-[#b8923e]/55 group-hover:border-[#8a6113] shadow-[0_6px_16px_rgba(15,23,42,0.1)]"
                  }`}
                >
                  <div
                    style={{
                      background: card.artBg,
                      borderColor: isDark ? "rgba(212,175,94,0.3)" : "#e2e8f0",
                    }}
                    className="relative w-full aspect-[4/3] overflow-hidden border-b"
                  >
                    <div className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.06]">
                      <CharacterArt
                        characterId={card.id}
                        imageUrl={card.imageUrl}
                        alt={card.name}
                        className="w-full h-full"
                      />
                    </div>
                  </div>
                  <div
                    style={{ backgroundColor: isDark ? "#0f1a2e" : "#ffffff" }}
                    className="px-2.5 py-2 text-center"
                  >
                    <h3
                      className={`font-extrabold text-xs sm:text-sm truncate ${
                        isDark ? "text-[#f4e7c3]" : "text-[#0f172a]"
                      }`}
                    >
                      {card.name}
                    </h3>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dreamy Cloud Stats Showcase: desktop hover side-card OR mobile/tablet centered tap modal */}
      {preview && (
        <>
          {/* Mobile/tablet tap backdrop scrim (tap outside to dismiss) */}
          {preview.mode === "modal" && (
            <div
              ref={scrimRef}
              onClick={(e) => {
                e.stopPropagation();
                setPreview(null);
              }}
              className="fixed inset-0 z-[108] bg-black/68 backdrop-blur-[3px]"
              aria-hidden="true"
            />
          )}

          <div
            ref={previewRef}
            key={`${preview.mode}-${preview.card.id}`}
            onClick={(e) => e.stopPropagation()}
            style={
              preview.mode === "hover"
                ? {
                    left: `${preview.left}px`,
                    top: `${preview.top}px`,
                    width: `${PREVIEW_WIDTH}px`,
                  }
                : {
                    width: "min(368px, calc(100vw - 28px))",
                  }
            }
            className={
              preview.mode === "hover"
                ? "hidden lg:flex fixed z-[110] pointer-events-none flex-col items-center overflow-visible"
                : "fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[110] flex flex-col items-center overflow-visible max-h-[92dvh]"
            }
            role={preview.mode === "modal" ? "dialog" : undefined}
            aria-modal={preview.mode === "modal" ? true : undefined}
            aria-hidden={preview.mode === "hover" ? true : undefined}
          >
            {/* Mobile/tablet close button */}
            {preview.mode === "modal" && (
              <button
                type="button"
                onClick={() => setPreview(null)}
                aria-label="Close character details"
                className={`absolute -top-2 right-1 z-30 w-8 h-8 rounded-full border-2 flex items-center justify-center shadow-lg cursor-pointer transition-transform active:scale-95 ${
                  isDark
                    ? "bg-[#091529] border-[#f0cf7b] text-[#f0cf7b]"
                    : "bg-white border-[#7dd3fc] text-[#0c4a6e]"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Playful thought-bubble trail dots (desktop hover pointing toward hovered card) */}
            {preview.mode === "hover" && (
              <>
                <span
                  className={`preview-thought-dot absolute top-[128px] w-3.5 h-3.5 rounded-full border-2 ${
                    preview.side === "right" ? "-left-3" : "-right-3"
                  } ${
                    isDark
                      ? "bg-[#112445] border-[#f0cf7b]"
                      : "bg-white border-[#7dd3fc] shadow-sm"
                  }`}
                />
                <span
                  className={`preview-thought-dot absolute top-[146px] w-2.5 h-2.5 rounded-full border-2 ${
                    preview.side === "right" ? "-left-6" : "-right-6"
                  } ${
                    isDark
                      ? "bg-[#112445] border-[#f0cf7b]"
                      : "bg-white border-[#7dd3fc] shadow-sm"
                  }`}
                />
              </>
            )}

          {/* Puffy Floating Cloud Portrait Frame */}
          <div className="preview-cloud-float relative w-full aspect-[16/11] -mb-5 z-10 overflow-visible">
            {/* Hidden responsive SVG clipPath definition */}
            <svg width="0" height="0" className="absolute" aria-hidden="true">
              <defs>
                <clipPath id="doraemon-cloud-clip" clipPathUnits="objectBoundingBox">
                  <path d={CLOUD_CLIP_PATH} />
                </clipPath>
              </defs>
            </svg>

            {/* Decorative side mini cloud puffs */}
            <span
              className={`preview-puff preview-puff-left absolute -left-2 bottom-9 w-9 h-7 rounded-full border-2 ${
                isDark
                  ? "bg-[#0d1f3d]/95 border-[#f0cf7b]/80 shadow-[0_6px_16px_rgba(240,207,123,0.28)]"
                  : "bg-white border-[#bae6fd] shadow-[0_6px_14px_rgba(14,165,233,0.2)]"
              }`}
            />
            <span
              className={`preview-puff preview-puff-right absolute -right-2 top-12 w-8 h-6 rounded-full border-2 ${
                isDark
                  ? "bg-[#0d1f3d]/95 border-[#f0cf7b]/80 shadow-[0_6px_16px_rgba(240,207,123,0.28)]"
                  : "bg-white border-[#bae6fd] shadow-[0_6px_14px_rgba(14,165,233,0.2)]"
              }`}
            />

            {/* Main Cloud Rim Glow + Clipped Artwork */}
            <div
              className={`preview-cloud-stage relative w-full h-full ${
                isDark
                  ? "drop-shadow-[0_14px_30px_rgba(0,0,0,0.75)]"
                  : "drop-shadow-[0_16px_28px_rgba(14,165,233,0.28)]"
              }`}
            >
              {/* Soft outer cloud outline layer */}
              <svg
                viewBox="0 0 1 1"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full scale-[1.03]"
                aria-hidden="true"
              >
                <path
                  d={CLOUD_CLIP_PATH}
                  fill={isDark ? "#f0cf7b" : "#ffffff"}
                  stroke={isDark ? "#fde68a" : "#7dd3fc"}
                  strokeWidth="0.018"
                />
              </svg>

              {/* Clipped high-res portrait */}
              <div
                style={{
                  clipPath: "url(#doraemon-cloud-clip)",
                  background: preview.card.artBg,
                }}
                className="relative w-full h-full overflow-hidden"
              >
                <div className="preview-art-zoom w-full h-full will-change-transform">
                  <CharacterArt
                    characterId={preview.card.id}
                    imageUrl={preview.card.imageUrl}
                    alt={preview.card.name}
                    className="w-full h-full"
                  />
                </div>

                {/* Dreamy soft bottom vignette */}
                <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />

                {/* Diagonal shimmering sunbeam sweep */}
                <div
                  className="preview-sheen absolute inset-y-0 -left-1/3 w-1/2 -skew-x-12 pointer-events-none"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,250,210,0.58) 50%, rgba(255,255,255,0) 100%)",
                  }}
                />
              </div>

              {/* Dreamy Floating Character Name Pill */}
              <div className="preview-title absolute inset-x-0 bottom-2 flex justify-center px-6">
                <h3
                  style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
                  className={`px-4 py-1 rounded-full border-2 text-sm font-black tracking-wide truncate max-w-full shadow-lg ${
                    isDark
                      ? "bg-[#091529]/95 border-[#f0cf7b] text-[#fff7dc]"
                      : "bg-white/95 border-[#7dd3fc] text-[#0c4a6e]"
                  }`}
                >
                  {preview.card.name}
                </h3>
              </div>
            </div>

            {/* Twinkling 4-point sparkles dancing around the cloud */}
            {SPARKLE_SPOTS.map((sp, i) => (
              <svg
                key={i}
                viewBox="0 0 24 24"
                style={{
                  top: sp.top,
                  left: sp.left,
                  width: `${sp.size}px`,
                  height: `${sp.size}px`,
                }}
                className="preview-sparkle absolute drop-shadow-[0_0_6px_rgba(253,224,71,0.85)]"
                aria-hidden="true"
              >
                <path
                  d="M12 0 L14.8 9.2 L24 12 L14.8 14.8 L12 24 L9.2 14.8 L0 12 L9.2 9.2 Z"
                  fill={sp.color}
                />
              </svg>
            ))}
          </div>

          {/* Fluffy Pill-Shaped Stats Card tucked neatly under the cloud */}
          <div
            className={`w-[92%] rounded-[28px] border-2 px-4 pt-7 pb-3.5 flex flex-col gap-2 backdrop-blur-md ${
              isDark
                ? "bg-[#081224]/95 border-[#e6be58]/85 shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
                : "bg-white/96 border-[#7dd3fc] shadow-[0_20px_50px_rgba(14,165,233,0.25)]"
            }`}
          >
            <p
              className={`preview-title text-[11px] font-semibold text-center leading-snug truncate ${
                isDark ? "text-[#f0e2bd]" : "text-[#0369a1]"
              }`}
            >
              {preview.card.tagline}
            </p>

            <div className="flex flex-col gap-2">
              {ATTRIBUTE_LIST.map((attr) => {
                const rawVal = preview.card.attributes[attr.key];
                const pct = normalizeAttributeValue(attr.key, rawVal);

                return (
                  <div
                    key={attr.key}
                    className="preview-stat-row flex items-center gap-2.5"
                  >
                    <span
                      className={`w-[82px] shrink-0 text-[10px] font-extrabold uppercase tracking-[0.06em] ${
                        isDark ? "text-[#e2e8f0]" : "text-[#334155]"
                      }`}
                    >
                      {attr.label}
                    </span>

                    <div
                      className={`relative flex-1 h-[2px] rounded-full ${
                        isDark ? "bg-white/14" : "bg-[#cbd5e1]/80"
                      }`}
                    >
                      <div
                        className="preview-stat-bar h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background: isDark
                            ? "linear-gradient(90deg, #f59e0b 0%, #fde047 55%, #38bdf8 100%)"
                            : "linear-gradient(90deg, #0ea5e9 0%, #38bdf8 55%, #f59e0b 100%)",
                          boxShadow: isDark
                            ? "0 0 6px rgba(56,189,248,0.45)"
                            : "0 0 5px rgba(14,165,233,0.35)",
                        }}
                      />
                      <span
                        aria-hidden="true"
                        className="preview-stat-dot pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[5px] h-[5px] rounded-full"
                        style={{
                          left: `${pct}%`,
                          backgroundColor: isDark ? "#7dd3fc" : "#0284c7",
                          boxShadow: isDark
                            ? "0 0 8px rgba(125,211,252,0.9)"
                            : "0 0 6px rgba(2,132,199,0.65)",
                        }}
                      />
                    </div>

                    <span
                      className={`w-[52px] shrink-0 text-right text-[11px] font-black tabular-nums whitespace-nowrap ${
                        isDark ? "text-[#fff6d6]" : "text-[#0f172a]"
                      }`}
                    >
                      {formatAttributeValue(attr.key, rawVal)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          </div>
        </>
      )}
    </div>
  );
}
