"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  HelpCircle,
  Home,
  Layers,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { ScreenMode, SiteTheme } from "@/types/game";

interface FullscreenDocument extends Document {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface GameHeaderProps {
  screen: ScreenMode;
  round: number;
  potCount: number;
  muted: boolean;
  theme: SiteTheme;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onOpenRules: () => void;
  onGoHome: () => void;
  onRestart?: () => void;
  myCardsCount?: number;
  myCardsLabel?: string;
  onOpenMyCards?: () => void;
}

const ROYAL_ICON_BTN =
  "px-2.5 sm:px-3 lg:px-3.5 py-1.5 sm:py-2 lg:py-2.5 text-xs lg:text-[13px] font-bold uppercase tracking-wider rounded-none flex items-center gap-1.5 cursor-pointer " +
  "text-[#f4e7c3] hover:text-[#fff8dc] border border-[#d4af5e]/50 " +
  "bg-black/28 hover:bg-black/48 backdrop-blur-[3px] transition-colors";

const LIGHT_ICON_BTN =
  "px-2.5 sm:px-3 lg:px-3.5 py-1.5 sm:py-2 lg:py-2.5 text-xs lg:text-[13px] font-bold uppercase tracking-wider rounded-none flex items-center gap-1.5 cursor-pointer " +
  "text-[#1e293b] hover:text-[#0f172a] border border-[#9c7426]/45 " +
  "bg-white/32 hover:bg-white/55 backdrop-blur-[3px] transition-colors";

/** Minimal header: hamburger menu on mobile (portrait & landscape), inline controls on tablet/desktop. */
export function GameHeader({
  screen,
  round,
  potCount,
  muted,
  theme,
  onToggleTheme,
  onToggleMute,
  onOpenRules,
  onGoHome,
  onRestart,
  myCardsCount = 0,
  myCardsLabel,
  onOpenMyCards,
}: GameHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(true);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isDark = theme === "mono";
  const isRoyalOverlay = screen === "home" || screen === "gameover";
  const utilBtn = isDark ? ROYAL_ICON_BTN : LIGHT_ICON_BTN;

  useEffect(() => {
    const sync = () => {
      const doc = document as FullscreenDocument;
      const el = document.documentElement as FullscreenElement;
      const supported = Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
      setCanFullscreen(supported);
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };

    const init = window.setTimeout(sync, 0);
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      window.clearTimeout(init);
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  const handleToggleFullscreen = () => {
    const doc = document as FullscreenDocument;
    const el = document.documentElement as FullscreenElement;
    const active = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);

    if (active) {
      if (doc.exitFullscreen) {
        void doc.exitFullscreen().catch(() => {});
      } else if (doc.webkitExitFullscreen) {
        void doc.webkitExitFullscreen();
      }
    } else if (el.requestFullscreen) {
      void el.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
    } else if (el.webkitRequestFullscreen) {
      void el.webkitRequestFullscreen();
    }
  };

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  const runAction = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  const menuItemClass = `w-full px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
    isDark
      ? "text-[#f4e7c3] hover:bg-[#152646]"
      : "text-[#0f172a] hover:bg-[#f1f5f9]"
  }`;

  return (
    <header
      className={`${
        isRoyalOverlay
          ? "fixed top-0 inset-x-0 px-3 pt-2.5 sm:px-8 sm:pt-5"
          : "relative shrink-0 w-full px-2.5 pt-2 pb-1 sm:px-5 sm:pt-3 sm:pb-1.5"
      } z-40 flex items-center justify-between gap-1.5 sm:gap-2 pointer-events-none`}
    >
      {/* Left slot: compact Round badge on mobile battle, full left strip on desktop */}
      <div className="pointer-events-auto inline-flex items-stretch">
        {!isRoyalOverlay && (
          <>
            <button
              onClick={onGoHome}
              className={`header-desktop-only px-3 lg:px-3.5 py-2 lg:py-2.5 text-xs lg:text-[13px] font-bold uppercase tracking-wider rounded-none items-center gap-1.5 cursor-pointer border -mr-px transition-colors backdrop-blur-[3px] ${
                isDark
                  ? "bg-black/28 hover:bg-black/48 text-[#f4e7c3] border-[#d4af5e]/50"
                  : "bg-white/32 hover:bg-white/55 text-[#1e293b] border-[#9c7426]/45"
              }`}
              title="Home"
            >
              <Home className={`w-3.5 h-3.5 ${isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"}`} />
              <span>Home</span>
            </button>

            {screen === "battle" && (
              <div
                className={`border px-2.5 sm:px-3 lg:px-3.5 py-1.5 sm:py-2 lg:py-2.5 text-[11px] sm:text-xs lg:text-[13px] font-extrabold flex items-center gap-1.5 sm:gap-2 rounded-none tabular-nums backdrop-blur-[3px] ${
                  isDark
                    ? "bg-black/28 border-[#d4af5e]/50 text-[#f7eccb]"
                    : "bg-white/32 border-[#9c7426]/45 text-[#0f172a]"
                }`}
              >
                <span>Round {round}</span>
                {potCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-none ${
                      isDark ? "bg-[#d4af5e] text-[#091326]" : "bg-[#0f172a] text-[#fde047]"
                    }`}
                  >
                    Pot {potCount}
                  </span>
                )}
              </div>
            )}

            {screen === "battle" && onRestart && (
              <button
                onClick={onRestart}
                className={`header-desktop-only border border-l-0 px-3 lg:px-3.5 py-2 lg:py-2.5 text-xs lg:text-[13px] font-bold rounded-none items-center gap-1.5 cursor-pointer transition-colors backdrop-blur-[3px] ${
                  isDark
                    ? "bg-black/28 hover:bg-black/48 border-[#d4af5e]/50 text-[#f4e7c3]"
                    : "bg-white/32 hover:bg-white/55 border-[#9c7426]/45 text-[#1e293b]"
                }`}
                title="Reshuffle & restart"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart</span>
              </button>
            )}

            {screen === "battle" && onOpenMyCards && myCardsCount > 0 && (
              <button
                onClick={onOpenMyCards}
                className={`border border-l-0 px-2.5 sm:px-3 lg:px-3.5 py-1.5 sm:py-2 lg:py-2.5 text-[11px] sm:text-xs lg:text-[13px] font-bold uppercase tracking-wider rounded-none flex items-center gap-1.5 cursor-pointer transition-colors backdrop-blur-[3px] tabular-nums ${
                  isDark
                    ? "bg-black/28 hover:bg-black/48 border-[#d4af5e]/50 text-[#f0cf7b] hover:text-[#fff8dc]"
                    : "bg-white/32 hover:bg-white/55 border-[#9c7426]/45 text-[#8a6113] hover:text-[#0f172a]"
                }`}
                title="View your cards in order"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="header-desktop-only">{myCardsLabel ?? `My Cards (${myCardsCount})`}</span>
                <span className="header-mobile-only">{myCardsCount}</span>
              </button>
            )}
          </>
        )}
      </div>

      {/* Right slot: inline controls on tablet/desktop, Hamburger menu on all mobile (portrait & landscape) */}
      <div className="pointer-events-auto relative" ref={menuRef}>
        {/* Desktop / Tablet inline controls */}
        <div className="header-desktop-only items-stretch gap-2">
          <button
            onClick={onToggleTheme}
            className={utilBtn}
            title={isDark ? "Switch to Light theme" : "Switch to Black theme"}
            aria-label={isDark ? "Switch to Light theme" : "Switch to Black theme"}
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#f0cf7b]" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#0f172a]" />
                <span>Dark</span>
              </>
            )}
          </button>

          {!isRoyalOverlay && (
            <button
              onClick={onOpenRules}
              className={utilBtn}
              title="Rules"
              aria-label="Rules"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          )}

          {canFullscreen && (
            <button
              onClick={handleToggleFullscreen}
              className={utilBtn}
              title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          <button
            onClick={onToggleMute}
            className={utilBtn}
            title={muted ? "Unmute sound" : "Mute sound"}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 opacity-60" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Mobile Hamburger Trigger */}
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className={`header-mobile-only ${utilBtn} p-2`}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? (
            <X className="w-4 h-4" />
          ) : (
            <Menu className="w-4 h-4" />
          )}
        </button>

        {/* Mobile Hamburger Dropdown Menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className={`header-mobile-block absolute right-0 mt-1.5 w-48 border rounded-none shadow-[0_14px_34px_rgba(0,0,0,0.28)] divide-y backdrop-blur-md overflow-hidden ${
                isDark
                  ? "bg-[#091529]/96 border-[#d4af5e]/75 divide-[#d4af5e]/20"
                  : "bg-white/98 border-[#cbd5e1] divide-[#e2e8f0]"
              }`}
            >
              {!isRoyalOverlay && (
                <button
                  onClick={() => runAction(onGoHome)}
                  className={menuItemClass}
                >
                  <Home className={`w-4 h-4 shrink-0 ${isDark ? "text-[#f0cf7b]" : "text-[#0f172a]"}`} />
                  <span>Home</span>
                </button>
              )}

              {screen === "battle" && onRestart && (
                <button
                  onClick={() => runAction(onRestart)}
                  className={menuItemClass}
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>Restart</span>
                </button>
              )}

              <button
                onClick={() => runAction(onToggleTheme)}
                className={menuItemClass}
              >
                {isDark ? (
                  <>
                    <Sun className="w-4 h-4 shrink-0 text-[#f0cf7b]" />
                    <span>Light Theme</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 shrink-0 text-[#0f172a]" />
                    <span>Dark Theme</span>
                  </>
                )}
              </button>

              {canFullscreen && (
                <button
                  onClick={() => runAction(handleToggleFullscreen)}
                  className={menuItemClass}
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="w-4 h-4 shrink-0" />
                      <span>Exit Fullscreen</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-4 h-4 shrink-0" />
                      <span>Fullscreen</span>
                    </>
                  )}
                </button>
              )}

              <button
                onClick={() => runAction(onOpenRules)}
                className={menuItemClass}
              >
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>Rules</span>
              </button>

              <button
                onClick={() => runAction(onToggleMute)}
                className={menuItemClass}
              >
                {muted ? (
                  <>
                    <VolumeX className="w-4 h-4 shrink-0 opacity-60" />
                    <span>Unmute Sound</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 shrink-0" />
                    <span>Mute Sound</span>
                  </>
                )}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
