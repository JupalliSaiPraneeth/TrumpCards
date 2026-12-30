"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ShuffleDeck, type ShuffleDeckHandle } from "./ShuffleDeck";
import { DeckGalleryModal } from "./DeckGalleryModal";
import { CHARACTER_CARDS } from "@/data/characters";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

interface HomeScreenProps {
  onPlay: () => void;
  onOnline: () => void;
  onHowToPlay: () => void;
  shuffleRef?: React.RefObject<ShuffleDeckHandle | null>;
  onShuffleSound?: () => void;
}

const TITLE_TEXT = "Card Battle";

const ROYAL_BTN_DARK =
  "hero-btn px-4 sm:px-7 py-3 sm:py-3.5 text-[11px] sm:text-sm font-extrabold uppercase tracking-[0.14em] sm:tracking-[0.16em] rounded-none flex items-center justify-center cursor-pointer whitespace-nowrap " +
  "text-[#f4e7c3] hover:text-[#fff8dc] border border-[#d4af5e] " +
  "bg-gradient-to-b from-[#152646] to-[#091326] hover:from-[#1d3560] hover:to-[#0d1c36] " +
  "shadow-[inset_0_0_0_3px_#091326,inset_0_0_0_4px_rgba(212,175,94,0.55),0_6px_20px_rgba(0,0,0,0.5)] " +
  "hover:shadow-[inset_0_0_0_3px_#0d1c36,inset_0_0_0_4px_rgba(244,211,128,0.88),0_0_24px_rgba(212,175,94,0.42),0_8px_24px_rgba(0,0,0,0.55)] " +
  "transition-colors duration-150";

const ROYAL_BTN_LIGHT =
  "hero-btn px-4 sm:px-7 py-3 sm:py-3.5 text-[11px] sm:text-sm font-extrabold uppercase tracking-[0.14em] sm:tracking-[0.16em] rounded-none flex items-center justify-center cursor-pointer whitespace-nowrap " +
  "text-[#1e293b] hover:text-[#0f172a] border border-[#b8923e] " +
  "bg-gradient-to-b from-[#fffef9] to-[#f3ecd8] hover:from-[#ffffff] hover:to-[#efe3c2] " +
  "shadow-[inset_0_0_0_3px_#fdfaf1,inset_0_0_0_4px_rgba(184,146,62,0.42),0_6px_18px_rgba(15,23,42,0.16)] " +
  "hover:shadow-[inset_0_0_0_3px_#ffffff,inset_0_0_0_4px_rgba(184,146,62,0.75),0_8px_22px_rgba(184,146,62,0.28)] " +
  "transition-colors duration-150";

const GOLD_CHAR_DARK: React.CSSProperties = {
  fontFamily: "var(--font-cinzel), Georgia, serif",
  color: "#f0cf7b",
  backgroundImage:
    "linear-gradient(180deg, #fff8d6 0%, #f0cf7b 34%, #d4a64a 66%, #997024 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  WebkitTextFillColor: "transparent",
  filter:
    "drop-shadow(0 4px 10px rgba(0,0,0,0.68)) drop-shadow(0 1px 0 rgba(255,245,200,0.28))",
};

const GOLD_CHAR_LIGHT: React.CSSProperties = {
  fontFamily: "var(--font-cinzel), Georgia, serif",
  color: "#1e293b",
  backgroundImage:
    "linear-gradient(180deg, #0f172a 0%, #1e3a5f 48%, #7a5818 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  WebkitTextFillColor: "transparent",
  filter: "drop-shadow(0 2px 6px rgba(255,255,255,0.65))",
};

const GHOST_CARDS = [
  { id: "outer-l", rotate: -14, x: -168, y: 22, opacity: 0.48 },
  { id: "inner-l", rotate: -7, x: -96, y: 10, opacity: 0.65 },
  { id: "inner-r", rotate: 7, x: 96, y: 10, opacity: 0.65 },
  { id: "outer-r", rotate: 14, x: 168, y: 22, opacity: 0.48 },
];

export function HomeScreen({
  onPlay,
  onOnline,
  onHowToPlay,
  shuffleRef: externalRef,
  onShuffleSound,
}: HomeScreenProps) {
  const internalRef = useRef<ShuffleDeckHandle | null>(null);
  const deckRef = externalRef ?? internalRef;
  const rootRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const deckFloatRef = useRef<HTMLDivElement | null>(null);
  const fanLayerRef = useRef<HTMLDivElement | null>(null);
  const [showDeckPreview, setShowDeckPreview] = useState(false);
  const isDark = useSiteTheme() === "mono";
  const isOnline = useOnlineStatus();
  const royalBtnClass = isDark ? ROYAL_BTN_DARK : ROYAL_BTN_LIGHT;
  const charStyle = isDark ? GOLD_CHAR_DARK : GOLD_CHAR_LIGHT;

  const handleShuffle = () => {
    onShuffleSound?.();
    deckRef.current?.triggerShuffle();
  };

  // Slow, smooth GSAP opening formation reveal
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      if (prefersReduced) {
        GHOST_CARDS.forEach((card) => {
          gsap.set(`[data-ghost="${card.id}"]`, {
            x: card.x,
            y: card.y,
            rotation: card.rotate,
            opacity: card.opacity,
          });
        });
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      // Initial hidden/unformed states
      gsap.set(".hero-halo", { scale: 0.25, opacity: 0 });
      gsap.set(".hero-deck", { y: 68, scale: 0.84, opacity: 0, rotateX: 14, transformPerspective: 900 });
      gsap.set(".hero-ghost", { x: 0, y: 12, rotation: 0, scale: 0.9, opacity: 0 });
      gsap.set(".hero-plaque", { y: -16, scaleX: 0.72, opacity: 0 });
      gsap.set(".hero-flourish", { scaleX: 0.4, opacity: 0 });
      gsap.set(".hero-char", { y: 30, opacity: 0, scale: 0.9, filter: "blur(4px)" });
      gsap.set(".hero-btn", { y: 24, opacity: 0 });
      gsap.set(".hero-footer", { y: 14, opacity: 0 });

      // Act 1: Golden aura blooms & centerpiece deck rises gracefully
      tl.to(".hero-halo", {
        scale: 1,
        opacity: 0.36,
        duration: 1.15,
        ease: "power2.out",
      })
        .to(
          ".hero-deck",
          {
            y: 0,
            scale: 1,
            opacity: 1,
            rotateX: 0,
            duration: 1.1,
            ease: "expo.out",
          },
          0.12
        )

        // Act 2: Ghosted gold-wireframe cards unfold smoothly out from behind deck
        .to(
          '[data-ghost="inner-l"]',
          { x: -96, y: 10, rotation: -7, scale: 1, opacity: 0.65, duration: 0.95, ease: "power3.out" },
          0.62
        )
        .to(
          '[data-ghost="inner-r"]',
          { x: 96, y: 10, rotation: 7, scale: 1, opacity: 0.65, duration: 0.95, ease: "power3.out" },
          0.62
        )
        .to(
          '[data-ghost="outer-l"]',
          { x: -168, y: 22, rotation: -14, scale: 1, opacity: 0.48, duration: 1.05, ease: "power3.out" },
          0.78
        )
        .to(
          '[data-ghost="outer-r"]',
          { x: 168, y: 22, rotation: 14, scale: 1, opacity: 0.48, duration: 1.05, ease: "power3.out" },
          0.78
        )

        // Act 3: Royal filigree plaque & scrollwork unfurl
        .to(
          ".hero-plaque",
          { y: 0, scaleX: 1, opacity: 1, duration: 0.85, ease: "power3.out" },
          0.9
        )
        .to(
          ".hero-flourish",
          { scaleX: 1, opacity: 0.9, duration: 0.75, ease: "power2.out" },
          1.1
        )

        // Act 4: Embossed gold serif letters rise in a slow wave
        .to(
          ".hero-char",
          {
            y: 0,
            opacity: 1,
            scale: 1,
            filter: "blur(0px)",
            duration: 0.8,
            stagger: 0.055,
            ease: "power3.out",
          },
          1.08
        )

        // Act 5: Four royal buttons glide smoothly into formation
        .to(
          ".hero-btn",
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            stagger: 0.1,
            ease: "power3.out",
          },
          1.7
        )

        // Act 6: Champagne footer settles softly
        .to(
          ".hero-footer",
          { y: 0, opacity: 1, duration: 0.65, ease: "power2.out" },
          2.15
        );

      // Continuous serene levitation on centerpiece deck once arrived
      gsap.to(".hero-deck-float", {
        y: -7,
        duration: 3.1,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
        delay: 1.3,
      });

      // Gentle breathing glow on golden halo
      gsap.to(".hero-halo", {
        scale: 1.12,
        opacity: 0.44,
        duration: 3.4,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
        delay: 1.4,
      });
    }, root);

    // Subtle riffle shuffle right after the opening fan unfolds
    const shuffleTimer = window.setTimeout(() => {
      if (!prefersReduced) {
        deckRef.current?.triggerShuffle();
      }
    }, 2050);

    return () => {
      window.clearTimeout(shuffleTimer);
      ctx.revert();
    };
  }, [deckRef]);

  // Smooth interactive parallax gesture following pointer over the card stage
  useEffect(() => {
    const stage = stageRef.current;
    const deck = deckFloatRef.current;
    const fan = fanLayerRef.current;
    if (!stage || !deck || !fan) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const deckX = gsap.quickTo(deck, "x", { duration: 0.6, ease: "power3.out" });
    const deckY = gsap.quickTo(deck, "y", { duration: 0.6, ease: "power3.out" });
    const fanX = gsap.quickTo(fan, "x", { duration: 0.8, ease: "power3.out" });
    const fanY = gsap.quickTo(fan, "y", { duration: 0.8, ease: "power3.out" });

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = stage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      deckX(nx * 14);
      deckY(ny * 8);
      gsap.to(deck, {
        rotationY: nx * 8,
        rotationX: -ny * 6,
        duration: 0.6,
        ease: "power3.out",
        overwrite: "auto",
      });
      fanX(-nx * 10);
      fanY(-ny * 6);
    };

    const onLeave = () => {
      deckX(0);
      deckY(0);
      gsap.to(deck, {
        rotationX: 0,
        rotationY: 0,
        duration: 0.6,
        ease: "power3.out",
        overwrite: "auto",
      });
      fanX(0);
      fanY(0);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <main
      ref={rootRef}
      className="relative z-10 flex flex-col items-center justify-center h-full w-full overflow-hidden px-3 sm:px-4 py-2 sm:py-4"
    >
      {/* Ornate Filigree Gold Banner Plaque */}
      <div className="landscape-home-plaque relative flex flex-col items-center mb-1.5 sm:mb-2">
        <svg
          width="240"
          height="20"
          viewBox="0 0 240 20"
          className={`hero-flourish mb-[-6px] ${isDark ? "text-[#d4af5e]" : "text-[#9c7426]"}`}
          aria-hidden="true"
        >
          <path
            d="M20 14 H92 Q108 14 120 4 Q132 14 148 14 H220"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <circle cx="120" cy="4" r="2.2" fill="currentColor" />
          <path d="M104 12 Q112 7 120 12 Q128 7 136 12" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>

        <div
          className={`hero-plaque relative px-3.5 sm:px-8 py-1.5 border flex items-center gap-1.5 sm:gap-2 max-w-[92vw] ${
            isDark
              ? "bg-[#091529]/90 border-[#d4af5e] shadow-[0_4px_16px_rgba(0,0,0,0.45)]"
              : "bg-[#fffef8]/92 border-[#b8923e] shadow-[0_4px_14px_rgba(15,23,42,0.12)]"
          }`}
        >
          <p
            className={`text-[9px] sm:text-xs font-bold uppercase tracking-[0.16em] sm:tracking-[0.22em] whitespace-nowrap ${
              isDark ? "text-[#f3e6c2]" : "text-[#1e293b]"
            }`}
          >
            Doraemon • Character Cards
          </p>
        </div>

        <svg
          width="240"
          height="18"
          viewBox="0 0 240 18"
          className={`hero-flourish mt-[-5px] ${isDark ? "text-[#d4af5e]" : "text-[#9c7426]"}`}
          aria-hidden="true"
        >
          <path
            d="M34 5 H94 Q108 5 120 14 Q132 5 146 5 H206"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <circle cx="120" cy="14" r="1.8" fill="currentColor" />
        </svg>
      </div>

      {/* Regal Embossed Metallic Gold Letter-by-Letter Title */}
      <h1
        aria-label={TITLE_TEXT}
        className="landscape-home-title font-bold text-[2.25rem] sm:text-5xl md:text-[4.25rem] xl:text-[5rem] tracking-[0.04em] leading-[1.06] pb-0.5 sm:pb-1 text-center mb-1 sm:mb-3 select-none whitespace-nowrap shrink-0"
      >
        {TITLE_TEXT.split("").map((char, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            style={char === " " ? undefined : charStyle}
            className="hero-char inline-block"
          >
            {char === " " ? "\u00A0" : char}
          </span>
        ))}
      </h1>

      {/* Centerpiece Deck with Unfolding Gold Wireframe Fan & Gentle Parallax */}
      <div
        ref={stageRef}
        className="landscape-deck-stage relative flex items-center justify-center h-[200px] sm:h-[268px] lg:h-[315px] xl:h-[345px] w-full max-w-3xl mb-2 sm:mb-5 scale-[0.68] sm:scale-[0.88] lg:scale-[0.98] xl:scale-[1.06] shrink-0"
      >
        {/* Soft golden halo behind deck */}
        <div
          className="hero-halo pointer-events-none absolute w-80 h-80 sm:w-96 sm:h-96 rounded-full blur-3xl"
          style={{
            background: isDark
              ? "radial-gradient(circle, #f0cf7b 0%, transparent 70%)"
              : "radial-gradient(circle, rgba(240,207,123,0.75) 0%, transparent 70%)",
          }}
          aria-hidden="true"
        />

        {/* Symmetric ghosted fanned cards layer (unfolds smoothly via GSAP) */}
        <div
          ref={fanLayerRef}
          className="pointer-events-none absolute inset-0 hidden sm:flex items-center justify-center"
          aria-hidden="true"
        >
          {GHOST_CARDS.map((card) => (
            <div
              key={card.id}
              data-ghost={card.id}
              className={`hero-ghost absolute w-[184px] h-[264px] sm:w-[206px] sm:h-[296px] rounded-none border p-[6px] ${
                isDark
                  ? "border-[#d4af5e]/60 bg-[#0b1830]/25"
                  : "border-[#b8923e]/55 bg-white/45"
              }`}
            >
              <div className="relative w-full h-full border border-[#d4af5e]/45 rounded-none flex items-center justify-center">
                <span className="absolute top-1 left-1 w-1.5 h-1.5 border border-[#d4af5e]/60 rotate-45" />
                <span className="absolute top-1 right-1 w-1.5 h-1.5 border border-[#d4af5e]/60 rotate-45" />
                <span className="absolute bottom-1 left-1 w-1.5 h-1.5 border border-[#d4af5e]/60 rotate-45" />
                <span className="absolute bottom-1 right-1 w-1.5 h-1.5 border border-[#d4af5e]/60 rotate-45" />
                <div className="w-16 h-16 rounded-full border border-[#d4af5e]/40 flex items-center justify-center">
                  <div className="w-11 h-11 rounded-full border border-[#d4af5e]/30" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Live interactive riffle ShuffleDeck with /backsidecard.png */}
        <div ref={deckFloatRef} className="hero-deck relative z-10">
          <div
            className="hero-deck-float"
            style={{
              filter: isDark
                ? "drop-shadow(0 0 24px rgba(212,175,94,0.36)) drop-shadow(0 16px 28px rgba(0,0,0,0.58))"
                : "drop-shadow(0 0 18px rgba(184,146,62,0.25)) drop-shadow(0 14px 24px rgba(15,23,42,0.24))",
            }}
          >
            <ShuffleDeck
              ref={deckRef}
              cardCount={CHARACTER_CARDS.length}
              size="lg"
              autoPlayOnMount={false}
              interactive
              onShuffleStart={onShuffleSound}
            />
          </div>
        </div>
      </div>

      {/* Ornate Double-Gold Framed Buttons (compact grid on portrait mobile, single row on tablet+) */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-2 sm:gap-3 lg:gap-4 mb-2.5 sm:mb-4 w-full max-w-[332px] sm:max-w-none shrink-0">
        <button onClick={onPlay} className={`${royalBtnClass} landscape-home-btn sm:px-6 lg:px-8`}>
          Play Game
        </button>

        <button
          onClick={isOnline ? onOnline : undefined}
          disabled={!isOnline}
          title={
            isOnline
              ? "Play online with friends"
              : "Internet connection required for Online Rooms"
          }
          className={`${royalBtnClass} landscape-home-btn sm:px-6 lg:px-8 ${
            !isOnline ? "opacity-45 cursor-not-allowed pointer-events-none" : ""
          }`}
        >
          {isOnline ? "Online Room" : "Online (Offline)"}
        </button>

        <button onClick={handleShuffle} className={`${royalBtnClass} landscape-home-btn`}>
          Shuffle
        </button>

        <button
          onClick={() => setShowDeckPreview((v) => !v)}
          className={`${royalBtnClass} landscape-home-btn`}
        >
          View Deck
        </button>

        <button
          onClick={onHowToPlay}
          className={`${royalBtnClass} landscape-home-btn col-span-2 sm:col-span-1`}
        >
          Rules
        </button>
      </div>

      {/* Subtle offline notice when disconnected — local & AI play work fully offline */}
      {!isOnline && (
        <p
          className={`mb-2 px-3 py-1 border text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] text-center ${
            isDark
              ? "bg-[#091529]/85 border-[#d4af5e]/50 text-[#f0cf7b]"
              : "bg-white/90 border-[#b8923e]/60 text-[#8a6113]"
          }`}
        >
          Offline mode • Play vs AI &amp; local without internet
        </p>
      )}

      {/* Clean Footer Strip */}
      <div
        className={`hero-footer inline-flex items-center gap-2.5 sm:gap-3 px-4 sm:px-5 py-1.5 border text-[11px] sm:text-xs font-semibold tracking-wide ${
          isDark
            ? "bg-[#091529]/70 border-[#d4af5e]/35 text-[#efe1bc]"
            : "bg-white/85 border-[#b8923e]/45 text-[#1e293b] shadow-sm"
        }`}
      >
        <span>1–6 Players</span>
        <span className={isDark ? "text-[#d4af5e]/70" : "text-[#b8923e]"}>•</span>
        <span>7 Attributes</span>
        <span className={isDark ? "text-[#d4af5e]/70" : "text-[#b8923e]"}>•</span>
        <button
          onClick={onHowToPlay}
          className={`underline underline-offset-4 cursor-pointer ${
            isDark
              ? "decoration-[#d4af5e]/70 hover:text-[#fff6d6]"
              : "decoration-[#b8923e] hover:text-[#0f172a]"
          }`}
        >
          How to play
        </button>
      </div>

      {/* Sharp-edged Full Deck Browser Modal with smooth GSAP wave reveal */}
      <DeckGalleryModal
        open={showDeckPreview}
        onClose={() => setShowDeckPreview(false)}
      />
    </main>
  );
}
