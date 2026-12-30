"use client";

import { useLayoutEffect, useRef } from "react";
import { X } from "lucide-react";
import gsap from "gsap";
import { CharacterArt } from "./CharacterArt";
import {
  ATTRIBUTE_LIST,
  formatAttributeValue,
  normalizeAttributeValue,
} from "@/data/characters";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { CharacterCard } from "@/types/game";

export interface CloudPreviewState {
  card: CharacterCard;
  mode: "hover" | "modal";
  left: number;
  top: number;
  side: "left" | "right";
}

export const CLOUD_PREVIEW_WIDTH = 368;
export const CLOUD_PREVIEW_EST_HEIGHT = 486;
export const CLOUD_PREVIEW_GAP = 18;

// Smooth symmetric fluffy cloud silhouette (kept strictly inside 0..1 for objectBoundingBox clipPath)
const CLOUD_CLIP_PATH =
  "M 0.17 0.88 C 0.06 0.88 0.01 0.76 0.06 0.64 C 0.01 0.52 0.04 0.36 0.15 0.31 C 0.15 0.17 0.26 0.07 0.38 0.10 C 0.44 0.01 0.59 0.01 0.65 0.10 C 0.77 0.07 0.88 0.17 0.88 0.31 C 0.97 0.36 0.99 0.52 0.94 0.64 C 0.99 0.76 0.93 0.88 0.83 0.88 C 0.77 0.95 0.64 0.96 0.57 0.90 C 0.49 0.97 0.36 0.96 0.30 0.90 C 0.24 0.95 0.19 0.93 0.17 0.88 Z";

const SPARKLE_SPOTS = [
  { top: "6%", left: "10%", size: 14, color: "#fde047" },
  { top: "2%", left: "78%", size: 12, color: "#ffffff" },
  { top: "24%", left: "93%", size: 15, color: "#facc15" },
  { top: "40%", left: "1%", size: 11, color: "#7dd3fc" },
  { top: "86%", left: "89%", size: 13, color: "#fde047" },
];

export function canUseCloudHover(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(min-width: 1024px)").matches &&
    window.matchMedia("(hover: hover)").matches
  );
}

interface CloudCardShowcaseProps {
  preview: CloudPreviewState | null;
  clipId?: string;
  compactLandscape?: boolean;
  onClose: () => void;
}

/**
 * Reusable dreamy cloud stats showcase with bouncy GSAP animations,
 * floating sparkles, sunbeam sheen, and thin glowing stat lines.
 * - mode="hover": desktop/laptop side-card beside the hovered card
 * - mode="modal": pure-flexbox centered modal for mobile/tablet taps
 */
export function CloudCardShowcase({
  preview,
  clipId = "doraemon-cloud-clip-shared",
  compactLandscape = false,
  onClose,
}: CloudCardShowcaseProps) {
  const isDark = useSiteTheme() === "mono";
  const previewRef = useRef<HTMLDivElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);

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

      gsap.to(".preview-cloud-float", {
        y: -5,
        duration: 2.1,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: 0.45,
      });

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

  if (!preview) return null;

  const isSideBySide = preview.mode === "modal" && compactLandscape;

  const body = (
    <div
      className={
        isSideBySide
          ? "w-full flex flex-row items-center justify-center gap-3"
          : "w-full flex flex-col items-center"
      }
    >
      {/* Puffy Floating Cloud Portrait Frame */}
      <div
        className={`preview-cloud-float relative z-10 overflow-visible shrink-0 ${
          isSideBySide
            ? "w-[48%] aspect-[16/11]"
            : "w-full aspect-[16/10] sm:aspect-[16/11] -mb-5"
        }`}
      >
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <defs>
            <clipPath id={clipId} clipPathUnits="objectBoundingBox">
              <path d={CLOUD_CLIP_PATH} />
            </clipPath>
          </defs>
        </svg>

        <span
          className={`preview-puff preview-puff-left absolute -left-2 bottom-9 w-8 h-6 rounded-full border-2 ${
            isDark
              ? "bg-[#0d1f3d]/95 border-[#f0cf7b]/80 shadow-[0_6px_16px_rgba(240,207,123,0.28)]"
              : "bg-white border-[#bae6fd] shadow-[0_6px_14px_rgba(14,165,233,0.2)]"
          }`}
        />
        <span
          className={`preview-puff preview-puff-right absolute -right-2 top-10 w-7 h-5 rounded-full border-2 ${
            isDark
              ? "bg-[#0d1f3d]/95 border-[#f0cf7b]/80 shadow-[0_6px_16px_rgba(240,207,123,0.28)]"
              : "bg-white border-[#bae6fd] shadow-[0_6px_14px_rgba(14,165,233,0.2)]"
          }`}
        />

        <div
          className={`preview-cloud-stage relative w-full h-full ${
            isDark
              ? "drop-shadow-[0_14px_30px_rgba(0,0,0,0.75)]"
              : "drop-shadow-[0_16px_28px_rgba(14,165,233,0.28)]"
          }`}
        >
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

          <div
            style={{
              clipPath: `url(#${clipId})`,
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

            <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />

            <div
              className="preview-sheen absolute inset-y-0 -left-1/3 w-1/2 -skew-x-12 pointer-events-none"
              style={{
                background:
                  "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,250,210,0.58) 50%, rgba(255,255,255,0) 100%)",
              }}
            />
          </div>

          <div className="preview-title absolute inset-x-0 bottom-2 flex justify-center px-5">
            <h3
              style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
              className={`px-3.5 py-0.5 sm:py-1 rounded-full border-2 text-xs sm:text-sm font-black tracking-wide truncate max-w-full shadow-lg ${
                isDark
                  ? "bg-[#091529]/95 border-[#f0cf7b] text-[#fff7dc]"
                  : "bg-white/95 border-[#7dd3fc] text-[#0c4a6e]"
              }`}
            >
              {preview.card.name}
            </h3>
          </div>
        </div>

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

      {/* Fluffy Pill-Shaped Stats Card with Thin Glowing Hairline Lines */}
      <div
        className={`rounded-[24px] sm:rounded-[28px] border-2 backdrop-blur-md flex flex-col gap-1.5 sm:gap-2 ${
          isSideBySide
            ? "flex-1 min-w-0 px-3.5 py-3"
            : "w-[92%] px-4 pt-6 pb-3.5"
        } ${
          isDark
            ? "bg-[#081224]/95 border-[#e6be58]/85 shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
            : "bg-white/96 border-[#7dd3fc] shadow-[0_20px_50px_rgba(14,165,233,0.25)]"
        }`}
      >
        <p
          className={`preview-title text-[10px] sm:text-[11px] font-semibold text-center leading-snug truncate ${
            isDark ? "text-[#f0e2bd]" : "text-[#0369a1]"
          }`}
        >
          {preview.card.tagline}
        </p>

        <div className="flex flex-col gap-1.5 sm:gap-2">
          {ATTRIBUTE_LIST.map((attr) => {
            const rawVal = preview.card.attributes[attr.key];
            const pct = normalizeAttributeValue(attr.key, rawVal);

            return (
              <div
                key={attr.key}
                className="preview-stat-row flex items-center gap-2 sm:gap-2.5"
              >
                <span
                  className={`shrink-0 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-[0.06em] ${
                    isSideBySide ? "w-[74px]" : "w-[82px]"
                  } ${isDark ? "text-[#e2e8f0]" : "text-[#334155]"}`}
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
                  className={`shrink-0 text-right text-[10px] sm:text-[11px] font-black tabular-nums whitespace-nowrap ${
                    isSideBySide ? "w-[46px]" : "w-[52px]"
                  } ${isDark ? "text-[#fff6d6]" : "text-[#0f172a]"}`}
                >
                  {formatAttributeValue(attr.key, rawVal)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  if (preview.mode === "modal") {
    return (
      <>
        <div
          ref={scrimRef}
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="fixed inset-0 z-[108] bg-black/72 backdrop-blur-[4px]"
          aria-hidden="true"
        />

        <div
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          role="dialog"
          aria-modal="true"
          aria-label={`${preview.card.name} stats`}
        >
          <div
            ref={previewRef}
            key={`modal-${preview.card.id}`}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: isSideBySide
                ? "min(620px, calc(100% - 28px))"
                : "min(368px, calc(100% - 28px))",
            }}
            className="relative my-auto flex flex-col items-center overflow-visible"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close character details"
              className={`absolute -top-2 right-1 z-30 w-8 h-8 rounded-full border-2 flex items-center justify-center shadow-lg cursor-pointer transition-transform active:scale-95 ${
                isDark
                  ? "bg-[#091529] border-[#f0cf7b] text-[#f0cf7b]"
                  : "bg-white border-[#7dd3fc] text-[#0c4a6e]"
              }`}
            >
              <X className="w-4 h-4" />
            </button>

            {body}
          </div>
        </div>
      </>
    );
  }

  return (
    <div
      ref={previewRef}
      key={`hover-${preview.card.id}`}
      style={{
        left: `${preview.left}px`,
        top: `${preview.top}px`,
        width: `${CLOUD_PREVIEW_WIDTH}px`,
      }}
      className="hidden lg:flex fixed z-[110] pointer-events-none flex-col items-center overflow-visible"
      aria-hidden="true"
    >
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

      {body}
    </div>
  );
}
