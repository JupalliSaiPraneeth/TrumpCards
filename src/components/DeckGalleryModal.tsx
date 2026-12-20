"use client";

import { useLayoutEffect, useRef } from "react";
import { X } from "lucide-react";
import gsap from "gsap";
import { CharacterArt } from "./CharacterArt";
import { CHARACTER_CARDS } from "@/data/characters";
import { useSiteTheme } from "@/hooks/useSiteTheme";

interface DeckGalleryModalProps {
  open: boolean;
  onClose: () => void;
}

/** Sharp-edged royal Character Deck gallery with smooth GSAP wave reveal. */
export function DeckGalleryModal({ open, onClose }: DeckGalleryModalProps) {
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const isDark = useSiteTheme() === "mono";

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
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      ctx.revert();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-[4px] flex items-center justify-center p-3 sm:p-6"
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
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
            </p>
          </div>
          <button
            onClick={onClose}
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

        {/* Clean Portrait Grid (image + name only) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
          {CHARACTER_CARDS.map((card) => (
            <div
              key={card.id}
              style={{ backgroundColor: isDark ? "#0f1a2e" : "#ffffff" }}
              className={`deck-card group border rounded-none overflow-hidden hover:-translate-y-1.5 transition-[transform,border-color,box-shadow] duration-200 flex flex-col will-change-transform ${
                isDark
                  ? "border-[#d4af5e]/60 hover:border-[#f0cf7b] shadow-[0_6px_18px_rgba(0,0,0,0.45)] hover:shadow-[0_12px_28px_rgba(212,175,94,0.3)]"
                  : "border-[#b8923e]/55 hover:border-[#8a6113] shadow-[0_6px_16px_rgba(15,23,42,0.1)] hover:shadow-[0_12px_24px_rgba(184,146,62,0.25)]"
              }`}
            >
              <div
                className="h-[3px] w-full shrink-0"
                style={{ backgroundColor: card.themeColor }}
              />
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
          ))}
        </div>
      </div>
    </div>
  );
}
