"use client";

import Image from "next/image";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { getAvatarPreset } from "@/data/avatars";
import { getFinalStandings } from "@/lib/gameEngine";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { GameState } from "@/types/game";

interface GameOverScreenProps {
  state: GameState;
  onPlayAgain: () => void;
  onChangePlayers: () => void;
  onHome: () => void;
}

const CELEBRATION_SPARKS = [
  { top: "24%", left: "16%", size: 18, color: "#fde047" },
  { top: "18%", left: "80%", size: 16, color: "#ffffff" },
  { top: "48%", left: "10%", size: 14, color: "#facc15" },
  { top: "46%", left: "89%", size: 18, color: "#fde047" },
  { top: "74%", left: "20%", size: 15, color: "#7dd3fc" },
  { top: "76%", left: "81%", size: 14, color: "#f59e0b" },
];

const CONFETTI_PIECES = [
  { left: "10%", color: "#facc15", w: 7, h: 12, delay: 0.08, x: 24, r: 220 },
  { left: "18%", color: "#f87171", w: 6, h: 10, delay: 0.22, x: -18, r: -190 },
  { left: "28%", color: "#38bdf8", w: 8, h: 8, delay: 0.14, x: 30, r: 160 },
  { left: "38%", color: "#fde047", w: 6, h: 13, delay: 0.3, x: -24, r: 260 },
  { left: "48%", color: "#ffffff", w: 7, h: 9, delay: 0.04, x: 16, r: -240 },
  { left: "58%", color: "#f59e0b", w: 8, h: 11, delay: 0.26, x: -26, r: 200 },
  { left: "68%", color: "#4ade80", w: 6, h: 10, delay: 0.18, x: 20, r: -180 },
  { left: "78%", color: "#fde047", w: 7, h: 12, delay: 0.1, x: -30, r: 240 },
  { left: "88%", color: "#fb7185", w: 6, h: 11, delay: 0.24, x: -16, r: -210 },
  { left: "23%", color: "#fcd34d", w: 6, h: 8, delay: 0.36, x: 18, r: 180 },
  { left: "73%", color: "#7dd3fc", w: 7, h: 9, delay: 0.34, x: -22, r: -170 },
  { left: "52%", color: "#fde047", w: 6, h: 12, delay: 0.28, x: -14, r: 220 },
];

/**
 * Clean, non-scrolling, theme-aware victory screen with an immediate smooth GSAP
 * winner spotlight animation featuring /win-clean.png and the champion's name.
 */
export function GameOverScreen({
  state,
  onPlayAgain,
  onChangePlayers,
  onHome,
}: GameOverScreenProps) {
  const isDark = useSiteTheme() === "mono";
  const standings = useMemo(() => getFinalStandings(state), [state]);
  const champion = standings[0];

  const [showSpotlight, setShowSpotlight] = useState(Boolean(champion));
  const rootRef = useRef<HTMLElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const dismissingRef = useRef(false);

  const biggestPot = useMemo(
    () => state.history.reduce((max, r) => Math.max(max, r.potAwarded), 0),
    [state.history]
  );

  const longestStreak = useMemo(
    () => state.players.reduce((max, p) => Math.max(max, p.bestStreak), 0),
    [state.players]
  );

  const dismissSpotlight = useCallback(() => {
    if (dismissingRef.current || !showSpotlight) return;
    dismissingRef.current = true;
    const el = spotlightRef.current;
    if (!el) {
      setShowSpotlight(false);
      return;
    }
    gsap.to(el, {
      opacity: 0,
      scale: 1.04,
      duration: 0.42,
      ease: "power2.inOut",
      onComplete: () => {
        setShowSpotlight(false);
      },
    });
  }, [showSpotlight]);

  // Immediate smooth GSAP winner reveal spotlight on game completion
  useLayoutEffect(() => {
    if (!showSpotlight || !champion || !spotlightRef.current) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      const id = window.setTimeout(() => setShowSpotlight(false), 0);
      return () => window.clearTimeout(id);
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      gsap.set(spotlightRef.current, { opacity: 0 });
      gsap.set(".win-spot-aura", { opacity: 0, scale: 0.45 });
      gsap.set(".win-spot-ring", { opacity: 0.9, scale: 0.35 });
      gsap.set(".win-spot-badge", { opacity: 0, scale: 0.25, y: -20 });
      gsap.set(".win-spot-line", { scaleX: 0, transformOrigin: "center center" });
      gsap.set(".win-spot-eyebrow", { opacity: 0, y: 12, letterSpacing: "0.42em" });
      gsap.set(".win-spot-name", { opacity: 0, y: 20, scale: 0.9, letterSpacing: "0.18em" });
      gsap.set(".win-spot-meta", { opacity: 0, y: 10 });
      gsap.set(".win-spot-spark", { opacity: 0, scale: 0, rotate: -45 });
      gsap.set(".win-spot-hint", { opacity: 0 });

      tl.to(spotlightRef.current, {
        opacity: 1,
        duration: 0.32,
        ease: "power2.out",
      })
        .to(
          ".win-spot-aura",
          {
            opacity: 1,
            scale: 1,
            duration: 0.85,
            ease: "power3.out",
          },
          0.08
        )
        .to(
          ".win-spot-ring",
          {
            scale: 2.15,
            opacity: 0,
            duration: 1.05,
            stagger: 0.16,
            ease: "power3.out",
          },
          0.14
        )
        .to(
          ".win-spot-badge",
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.72,
            ease: "back.out(1.55)",
          },
          0.12
        )
        .to(
          ".win-spot-spark",
          {
            opacity: 1,
            scale: 1,
            rotate: 0,
            duration: 0.45,
            stagger: 0.06,
            ease: "back.out(2.2)",
          },
          0.26
        )
        .to(
          ".win-spot-line",
          {
            scaleX: 1,
            duration: 0.56,
            ease: "power3.out",
          },
          0.34
        )
        .to(
          ".win-spot-eyebrow",
          {
            opacity: 1,
            y: 0,
            letterSpacing: "0.32em",
            duration: 0.44,
            ease: "power3.out",
          },
          0.4
        )
        .to(
          ".win-spot-name",
          {
            opacity: 1,
            y: 0,
            scale: 1,
            letterSpacing: "0.06em",
            duration: 0.62,
            ease: "power4.out",
          },
          0.48
        )
        .to(
          ".win-spot-meta",
          {
            opacity: 1,
            y: 0,
            duration: 0.42,
            ease: "power2.out",
          },
          0.66
        )
        .to(
          ".win-spot-hint",
          {
            opacity: 0.78,
            duration: 0.4,
            ease: "power2.out",
          },
          1.15
        );

      // Gentle falling celebratory confetti ribbons
      gsap.fromTo(
        ".win-spot-confetti",
        { y: -40, opacity: 0 },
        {
          y: 520,
          opacity: 1,
          duration: 2.3,
          ease: "power1.in",
          stagger: { amount: 0.5, from: "random" },
        }
      );

      // Soft twinkling loop on surrounding 4-point stars
      gsap.to(".win-spot-spark", {
        scale: 1.28,
        rotate: 16,
        duration: 1.05,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: { each: 0.18, from: "random" },
        delay: 0.7,
      });

      // Gentle slow aura pulse
      gsap.to(".win-spot-aura", {
        scale: 1.08,
        duration: 1.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: 0.9,
      });

      // Automatically transition smoothly to the full standings
      const autoTimer = window.setTimeout(() => {
        dismissSpotlight();
      }, 2900);

      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
          dismissSpotlight();
        }
      };
      document.addEventListener("keydown", onKey);

      return () => {
        window.clearTimeout(autoTimer);
        document.removeEventListener("keydown", onKey);
      };
    }, spotlightRef);

    return () => ctx.revert();
  }, [showSpotlight, champion, dismissSpotlight]);

  // Smooth staggered reveal of the final standings panel once spotlight fades
  useLayoutEffect(() => {
    if (showSpotlight || !contentRef.current) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".go-stagger", {
        opacity: 0,
        y: 16,
        duration: 0.45,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "transform",
      });
    }, contentRef);

    return () => ctx.revert();
  }, [showSpotlight]);

  return (
    <main
      ref={rootRef}
      className="relative z-10 h-full w-full overflow-hidden flex flex-col items-center justify-center px-3.5 sm:px-6 py-2.5 sm:py-5"
    >
      {/* Final Standings Content */}
      <div
        ref={contentRef}
        className={`w-full max-w-md sm:max-w-lg lg:max-w-xl flex flex-col items-center text-center transition-opacity duration-300 ${
          showSpotlight ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        {/* Inline Champion Heading: {Name} + static win.png badge */}
        {champion && (
          <div className="go-stagger mb-3 sm:mb-5">
            <p
              className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.28em] mb-1 sm:mb-2 ${
                isDark ? "text-[#e5d5ad]/80" : "text-[#8a6113]"
              }`}
            >
              Champion
            </p>
            <h1
              style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
              className={`text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-[0.04em] leading-none ${
                isDark
                  ? "text-[#ffffff] drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)]"
                  : "text-[#0f172a] drop-shadow-[0_2px_10px_rgba(255,255,255,0.8)]"
              }`}
            >
              {champion.name}
            </h1>
            <p
              className={`text-xs sm:text-sm font-semibold mt-2.5 sm:mt-3 ${
                isDark ? "text-[#cbd5e1]" : "text-[#334155]"
              }`}
            >
              {champion.deck.length} cards · {state.round} rounds
              {Boolean(state.autoSimulatedRounds && state.autoSimulatedRounds > 0) && (
                <span className={isDark ? "text-[#94a3b8]" : "text-[#64748b]"}>
                  {" "}
                  ({state.autoSimulatedRounds} AI rounds skipped)
                </span>
              )}
            </p>
          </div>
        )}

        {/* Open minimal stats strip */}
        <div
          className={`go-stagger w-full grid grid-cols-3 divide-x border-y py-2 sm:py-3 mb-3 sm:mb-4 ${
            isDark
              ? "divide-white/15 border-white/15"
              : "divide-[#0f172a]/15 border-[#0f172a]/15"
          }`}
        >
          <div>
            <div
              style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
              className={`text-lg sm:text-2xl font-bold tabular-nums leading-none ${
                isDark ? "text-[#f4e4b5]" : "text-[#8a6113]"
              }`}
            >
              {state.round}
            </div>
            <div
              className={`text-[10px] font-semibold uppercase tracking-[0.18em] mt-1.5 ${
                isDark ? "text-[#94a3b8]" : "text-[#475569]"
              }`}
            >
              Rounds
            </div>
          </div>
          <div>
            <div
              style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
              className={`text-lg sm:text-2xl font-bold tabular-nums leading-none ${
                isDark ? "text-[#f4e4b5]" : "text-[#8a6113]"
              }`}
            >
              {biggestPot > 0 ? biggestPot : state.players.length}
            </div>
            <div
              className={`text-[10px] font-semibold uppercase tracking-[0.18em] mt-1.5 ${
                isDark ? "text-[#94a3b8]" : "text-[#475569]"
              }`}
            >
              {biggestPot > 0 ? "Max Pot" : "Peak Duel"}
            </div>
          </div>
          <div>
            <div
              style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
              className={`text-lg sm:text-2xl font-bold tabular-nums leading-none ${
                isDark ? "text-[#f4e4b5]" : "text-[#8a6113]"
              }`}
            >
              {longestStreak}x
            </div>
            <div
              className={`text-[10px] font-semibold uppercase tracking-[0.18em] mt-1.5 ${
                isDark ? "text-[#94a3b8]" : "text-[#475569]"
              }`}
            >
              Streak
            </div>
          </div>
        </div>

        {/* Clean frosted standings list */}
        <div
          className={`go-stagger w-full backdrop-blur-md border divide-y mb-3.5 sm:mb-5 text-left ${
            isDark
              ? "bg-[#0d1526]/78 border-white/12 divide-white/8"
              : "bg-white/90 border-[#cbd5e1] divide-[#e2e8f0] shadow-[0_12px_32px_rgba(15,23,42,0.1)]"
          }`}
        >
          {standings.map((p, idx) => {
            const accent = getAvatarPreset(p.avatarId).color;
            const isChamp = idx === 0;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-3 px-3 sm:px-4 ${
                  standings.length >= 5 ? "py-1.5" : "py-1.5 sm:py-2.5"
                } ${
                  isChamp
                    ? isDark
                      ? "bg-white/[0.06]"
                      : "bg-[#fef9e7]"
                    : ""
                }`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <span
                    className={`text-xs font-bold w-5 tabular-nums shrink-0 ${
                      isDark ? "text-[#94a3b8]" : "text-[#64748b]"
                    }`}
                  >
                    {idx + 1}.
                  </span>
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: isChamp
                        ? isDark
                          ? "#f0cf7b"
                          : "#b8923e"
                        : accent,
                    }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 leading-tight">
                    <div
                      className={`text-xs sm:text-sm font-bold truncate ${
                        isChamp
                          ? isDark
                            ? "text-[#ffffff]"
                            : "text-[#0f172a]"
                          : isDark
                          ? "text-[#e2e8f0]"
                          : "text-[#1e293b]"
                      }`}
                    >
                      {p.name}
                    </div>
                    <div
                      className={`text-[10px] sm:text-[11px] font-medium ${
                        isDark ? "text-[#94a3b8]" : "text-[#64748b]"
                      }`}
                    >
                      {p.roundsWon} won · {p.bestStreak}x best
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs font-bold tabular-nums shrink-0 ${
                    isChamp
                      ? isDark
                        ? "text-[#f4e4b5]"
                        : "text-[#8a6113]"
                      : isDark
                      ? "text-[#cbd5e1]"
                      : "text-[#334155]"
                  }`}
                >
                  {p.deck.length} cards
                </span>
              </div>
            );
          })}
        </div>

        {/* Simple, crisp buttons */}
        <div className="go-stagger flex items-center justify-center gap-2 sm:gap-3 w-full">
          <button
            onClick={onPlayAgain}
            style={
              isDark
                ? { backgroundColor: "#ffffff", color: "#0f172a" }
                : { backgroundColor: "#0f172a", color: "#ffffff" }
            }
            className="px-4 sm:px-7 py-2 sm:py-2.5 rounded-none text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.12em] sm:tracking-[0.16em] hover:opacity-90 transition cursor-pointer shadow-sm whitespace-nowrap"
          >
            Play Again
          </button>
          <button
            onClick={onChangePlayers}
            className={`px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-none text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] sm:tracking-[0.16em] border transition cursor-pointer whitespace-nowrap ${
              isDark
                ? "text-[#e2e8f0] hover:text-[#ffffff] bg-white/[0.06] hover:bg-white/[0.12] border-white/25"
                : "text-[#0f172a] bg-white/92 hover:bg-[#f1f5f9] border-[#cbd5e1] shadow-sm"
            }`}
          >
            Players
          </button>
          <button
            onClick={onHome}
            className={`px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-none text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] sm:tracking-[0.16em] border transition cursor-pointer whitespace-nowrap ${
              isDark
                ? "text-[#e2e8f0] hover:text-[#ffffff] bg-white/[0.06] hover:bg-white/[0.12] border-white/25"
                : "text-[#0f172a] bg-white/92 hover:bg-[#f1f5f9] border-[#cbd5e1] shadow-sm"
            }`}
          >
            Home
          </button>
        </div>
      </div>

      {/* Immediate Full-Screen GSAP Winner Spotlight Animation */}
      {showSpotlight && champion && (
        <div
          ref={spotlightRef}
          onClick={dismissSpotlight}
          role="dialog"
          aria-modal="true"
          aria-label={`Winner: ${champion.name}`}
          className={`fixed inset-0 z-[120] overflow-hidden flex flex-col items-center justify-center px-6 cursor-pointer select-none ${
            isDark
              ? "bg-[radial-gradient(circle_at_center,rgba(32,24,10,0.92)_0%,rgba(6,10,22,0.97)_70%)]"
              : "bg-[radial-gradient(circle_at_center,rgba(255,248,214,0.96)_0%,rgba(229,210,173,0.98)_74%)]"
          }`}
        >
          {/* Celebratory falling confetti ribbons */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {CONFETTI_PIECES.map((c, i) => (
              <span
                key={i}
                style={{
                  left: c.left,
                  top: "-20px",
                  width: `${c.w}px`,
                  height: `${c.h}px`,
                  backgroundColor: c.color,
                  transform: `translateX(${c.x}px) rotate(${c.r}deg)`,
                }}
                className="win-spot-confetti absolute rounded-[2px] opacity-0 shadow-sm"
              />
            ))}
          </div>

          {/* Twinkling 4-point sparkles */}
          {CELEBRATION_SPARKS.map((sp, i) => (
            <svg
              key={i}
              viewBox="0 0 24 24"
              style={{
                top: sp.top,
                left: sp.left,
                width: `${sp.size}px`,
                height: `${sp.size}px`,
              }}
              className="win-spot-spark pointer-events-none absolute drop-shadow-[0_0_10px_rgba(253,224,71,0.85)]"
              aria-hidden="true"
            >
              <path
                d="M12 0 L14.8 9.2 L24 12 L14.8 14.8 L12 24 L9.2 14.8 L0 12 L9.2 9.2 Z"
                fill={sp.color}
              />
            </svg>
          ))}

          {/* Center spotlight stack */}
          <div className="relative flex flex-col items-center text-center max-w-xl">
            {/* Soft golden radial aura */}
            <div
              className="win-spot-aura pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 sm:w-96 sm:h-96 rounded-full blur-3xl"
              style={{
                background: isDark
                  ? "radial-gradient(circle, rgba(250,204,21,0.38) 0%, rgba(234,179,8,0.12) 48%, transparent 72%)"
                  : "radial-gradient(circle, rgba(245,158,11,0.42) 0%, rgba(250,204,21,0.18) 48%, transparent 72%)",
              }}
              aria-hidden="true"
            />

            {/* Twin expanding shockwave rings */}
            <span
              className="win-spot-ring pointer-events-none absolute top-[34%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 sm:w-52 sm:h-52 rounded-full border-2 border-[#fde047]"
              aria-hidden="true"
            />
            <span
              className="win-spot-ring pointer-events-none absolute top-[34%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 sm:w-52 sm:h-52 rounded-full border border-[#f59e0b]"
              aria-hidden="true"
            />

            {/* Comic WINNER Burst Badge (/win-clean.png) */}
            <div className="win-spot-badge relative w-64 h-36 sm:w-96 sm:h-52 lg:w-[440px] lg:h-[235px] drop-shadow-[0_18px_42px_rgba(234,179,8,0.55)]">
              <Image
                src="/win-clean.png"
                alt="Winner"
                fill
                priority
                sizes="(max-width: 640px) 280px, 460px"
                className="object-contain"
                draggable={false}
              />
            </div>

            {/* Golden hairline sweep */}
            <div
              className={`win-spot-line w-48 sm:w-72 h-[2px] mt-1 mb-3 ${
                isDark
                  ? "bg-gradient-to-r from-transparent via-[#fde047] to-transparent"
                  : "bg-gradient-to-r from-transparent via-[#b45309] to-transparent"
              }`}
            />

            <p
              className={`win-spot-eyebrow text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.32em] ${
                isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"
              }`}
            >
              Champion
            </p>

            {/* Revealed Winner Name */}
            <h1
              style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
              className={`win-spot-name mt-1.5 text-3xl sm:text-5xl lg:text-6xl font-black tracking-[0.06em] leading-tight break-words max-w-[90vw] ${
                isDark
                  ? "text-[#fff8dc] drop-shadow-[0_6px_26px_rgba(250,204,21,0.45)]"
                  : "text-[#0f172a] drop-shadow-[0_3px_14px_rgba(255,255,255,0.85)]"
              }`}
            >
              {champion.name}
            </h1>

            <p
              className={`win-spot-meta mt-2 text-xs sm:text-sm font-bold tracking-wide ${
                isDark ? "text-[#e5d5ad]/90" : "text-[#475569]"
              }`}
            >
              {champion.deck.length} cards won · {state.round} rounds
            </p>

            <span
              className={`win-spot-hint mt-6 text-[10px] font-bold uppercase tracking-[0.22em] ${
                isDark ? "text-[#cbd5e1]" : "text-[#475569]"
              }`}
            >
              Tap to view standings
            </span>
          </div>
        </div>
      )}
    </main>
  );
}
