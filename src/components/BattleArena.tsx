"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot } from "lucide-react";
import { PlayerProfile } from "./PlayerProfile";
import { CharacterCard } from "./CharacterCard";
import { CategorySelector } from "./CategorySelector";
import { Countdown } from "./Countdown";
import { ResultAnnouncement } from "./ResultAnnouncement";
import { ShuffleDeck } from "./ShuffleDeck";
import { WinVideoOverlay } from "./WinVideoOverlay";
import { MyDeckModal } from "./MyDeckModal";
import { ATTRIBUTE_MAP } from "@/data/characters";
import { getAvatarPreset } from "@/data/avatars";
import { getWinVideoSources } from "@/data/winVideos";
import { getActivePlayers, hasActiveHumanPlayer } from "@/lib/gameEngine";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { AttributeKey, GameState } from "@/types/game";

interface BattleArenaProps {
  state: GameState;
  countdownValue: number | null;
  muted?: boolean;
  localPlayerId?: string;
  canAdvanceOnline?: boolean;
  deckModalOpenId?: string | null;
  onSetDeckModalOpenId?: (playerId: string | null) => void;
  onRefreshDeck?: () => void;
  onFinishDealing: () => void;
  onReadyToPeek: () => void;
  onSelectCategory: (key: AttributeKey) => void;
  onNextRound: () => void;
}

/**
 * Unified fixed-seat tabletop arena for ALL player counts (2–6 players):
 * - Every player stays permanently locked in their exact seat position from Round 1 to Game Over.
 * - Card sizes automatically shrink as player count grows so every seat, category bar,
 *   and Next Round button fit cleanly without overlap or scrolling on any screen.
 * - Supports both local play and server-authoritative online rooms (via localPlayerId).
 */
export function BattleArena({
  state,
  countdownValue,
  muted = false,
  localPlayerId,
  canAdvanceOnline = true,
  deckModalOpenId,
  onSetDeckModalOpenId,
  onRefreshDeck,
  onFinishDealing,
  onReadyToPeek,
  onSelectCategory,
  onNextRound,
}: BattleArenaProps) {
  const isDark = useSiteTheme() === "mono";
  const [dismissedVideoKey, setDismissedVideoKey] = useState<string | null>(null);
  const [internalDeckOwnerOpenId, setInternalDeckOwnerOpenId] = useState<string | null>(null);
  const deckOwnerOpenId = deckModalOpenId !== undefined ? deckModalOpenId : internalDeckOwnerOpenId;
  const setDeckOwnerOpenId = onSetDeckModalOpenId ?? setInternalDeckOwnerOpenId;
  const [isMobileView, setIsMobileView] = useState(false);
  const [isDesktopView, setIsDesktopView] = useState(false);
  const [isShortLandscape, setIsShortLandscape] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [effViewport, setEffViewport] = useState({ w: 800, h: 390 });

  useEffect(() => {
    const root = document.getElementById("landscape-app-root");
    let timers: number[] = [];
    let rafId = 0;

    const clearScheduled = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
    };

    const sync = () => {
      const vv = window.visualViewport;
      const vw = vv ? Math.round(vv.width) : window.innerWidth;
      const vh = vv ? Math.round(vv.height) : window.innerHeight;
      // Prefer the actual rendered root dimensions when available (handles delayed
      // tablet fullscreen / orientation layout updates without stale 100dvh values).
      const rootW = root && root.clientWidth > 0 ? root.clientWidth : 0;
      const rootH = root && root.clientHeight > 0 ? root.clientHeight : 0;

      // When CSS auto-rotates mobile/tablet portrait (< 1024px & portrait) into landscape,
      // #landscape-app-root already swaps width & height; fall back to swapping vw/vh.
      const isCssRotated = vh > vw && vw < 1024;
      const effW = rootW && rootH ? rootW : isCssRotated ? vh : vw;
      const effH = rootW && rootH ? rootH : isCssRotated ? vw : vh;

      // Keep CSS calc() variables locked to exact settled pixel dimensions on tablets/phones
      if (root) {
        root.style.setProperty("--app-w", `${effW}px`);
        root.style.setProperty("--app-h", `${effH}px`);
      }

      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
      setIsMobileView(effW < 768 || effH <= 520);
      setIsDesktopView(effW >= 1024);
      setIsShortLandscape(effH <= 520);
      setEffViewport((prev) =>
        prev.w === effW && prev.h === effH ? prev : { w: effW, h: effH }
      );
    };

    // Re-sync after browser finishes fullscreen & rotation layout transitions
    const scheduleSync = () => {
      sync();
      clearScheduled();
      rafId = window.requestAnimationFrame(sync);
      timers = [120, 320, 600].map((delay) => window.setTimeout(sync, delay));
    };

    scheduleSync();

    const ro =
      root && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => sync())
        : null;
    if (ro && root) ro.observe(root);

    window.addEventListener("resize", scheduleSync);
    window.addEventListener("orientationchange", scheduleSync);
    document.addEventListener("fullscreenchange", scheduleSync);
    document.addEventListener("webkitfullscreenchange", scheduleSync);
    window.visualViewport?.addEventListener("resize", scheduleSync);
    window.visualViewport?.addEventListener("scroll", sync);

    return () => {
      clearScheduled();
      ro?.disconnect();
      if (root) {
        root.style.removeProperty("--app-w");
        root.style.removeProperty("--app-h");
      }
      window.removeEventListener("resize", scheduleSync);
      window.removeEventListener("orientationchange", scheduleSync);
      document.removeEventListener("fullscreenchange", scheduleSync);
      document.removeEventListener("webkitfullscreenchange", scheduleSync);
      window.visualViewport?.removeEventListener("resize", scheduleSync);
      window.visualViewport?.removeEventListener("scroll", sync);
    };
  }, []);

  const activePlayer = state.players.find((p) => p.id === state.activePlayerId);
  const topCard = activePlayer?.deck[0];
  const playerCount = state.players.length;

  // Player whose own ordered deck can be viewed right now:
  // - Online mode: always the local viewer's own deck (server-redacted for everyone else).
  // - Local Single vs AI: the human player's deck.
  // - Local Pass-and-Play: the active human player on turn.
  const myDeckPlayer = (() => {
    if (state.phase === "dealing") return null;
    if (localPlayerId) {
      return state.players.find((p) => p.id === localPlayerId) ?? null;
    }
    if (state.mode === "single") {
      return state.players.find((p) => !p.isAI) ?? null;
    }
    return activePlayer && !activePlayer.isAI ? activePlayer : null;
  })();
  const isMyDeckOpen = Boolean(myDeckPlayer && deckOwnerOpenId === myDeckPlayer.id);
  const isRevealPhase = state.phase === "reveal" || state.phase === "collecting";
  const isCountdownPhase = state.phase === "countdown";
  const activePlayersLeft = getActivePlayers(state.players);
  const onlyAIRemaining =
    activePlayersLeft.length > 1 && !hasActiveHumanPlayer(state.players);
  const isFinalRound = activePlayersLeft.length <= 1 || onlyAIRemaining;

  // Derived round-win video clip (plays immediately on mobile reveal for featured characters)
  const activeWinVideo = (() => {
    if (state.phase !== "reveal" || !state.lastResult || state.lastResult.isTie) {
      return null;
    }
    const winId = state.lastResult.winnerId;
    if (!winId) return null;
    const winEntry = state.lastResult.entries.find((e) => e.playerId === winId);
    if (!winEntry) return null;
    const sources = getWinVideoSources(winEntry.card.id);
    if (!sources) return null;
    const winnerPlayer = state.players.find((p) => p.id === winId);
    return {
      key: `${state.round}-${winId}-${winEntry.card.id}`,
      sources,
      winnerName: winnerPlayer?.name ?? "Winner",
      cardName: winEntry.card.name,
    };
  })();

  const activeVideoKey = activeWinVideo?.key ?? null;
  const showWinVideo = Boolean(
    isMobileView && activeVideoKey && dismissedVideoKey !== activeVideoKey
  );
  const handleCloseWinVideo = useCallback(() => {
    if (activeVideoKey) {
      setDismissedVideoKey(activeVideoKey);
    }
  }, [activeVideoKey]);

  const finishedRef = useRef(false);
  useEffect(() => {
    if (state.phase === "dealing") {
      finishedRef.current = false;
    }
  }, [state.phase]);

  const handleShuffleComplete = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinishDealing();
  }, [onFinishDealing]);

  const selectedMeta = state.selectedCategory
    ? ATTRIBUTE_MAP[state.selectedCategory]
    : null;

  const playersGridClass = isShortLandscape
    ? "inline-flex"
    : playerCount <= 2
      ? "grid grid-cols-2 sm:inline-flex"
      : playerCount === 3
        ? "grid grid-cols-3 sm:inline-flex"
        : playerCount === 4
          ? "grid grid-cols-2 sm:inline-flex"
          : "grid grid-cols-3 sm:inline-flex";

  // Always one horizontal row in landscape (mobile, tablet, laptop, large monitors).
  const seatRowClass = "flex flex-nowrap items-center justify-center";

  // Active tabletop seats exclude eliminated players so remaining cards close the gap in order.
  // (The top scoreboard bar intentionally keeps all state.players, showing OUT.)
  const visiblePlayers = state.players.filter((p) =>
    Boolean(state.playedCards[p.id] ?? p.deck[0])
  );
  const seatCount = Math.max(1, visiblePlayers.length);
  // Dedicated 3-column VS Duel Stage for ALL 2-player matches (online & offline)
  // on mobile & tablet across every phase:
  // [BIG P1 CARD] [CENTER VS / FULL CATEGORY / RESULT PANEL] [BIG P2 CARD]
  const isMobileDuel = Boolean(playerCount === 2 && !isDesktopView);

  // Dedicated personal cockpit for ONLINE 3–6 player matches on mobile & tablet
  // (Laptops & large monitors keep the existing multi-seat table unchanged!)
  const myOnlinePlayer = localPlayerId
    ? state.players.find((p) => p.id === localPlayerId) ?? null
    : null;
  const myOnlineCard = myOnlinePlayer
    ? (state.playedCards[myOnlinePlayer.id] ?? myOnlinePlayer.deck[0] ?? null)
    : null;

  const personalPlayer = localPlayerId ? myOnlinePlayer : null;
  const personalCard = personalPlayer
    ? (state.playedCards[personalPlayer.id] ?? personalPlayer.deck[0] ?? null)
    : null;
  const isPersonalStage = Boolean(
    !isDesktopView &&
      !isMobileDuel &&
      !isRevealPhase &&
      state.phase !== "dealing" &&
      personalPlayer &&
      personalCard
  );

  const onlineDims = (() => {
    const { w: effW, h: effH } = effViewport;
    const isShort = effH <= 520;
    const headerH = effH <= 460 ? 44 : 56;
    const scoreboardH = isShort ? 26 : 36;
    const bottomSafeH = isShort ? (isFullscreen ? 34 : 30) : 38;
    const stageH = Math.max(180, effH - headerH - scoreboardH - 12 - bottomSafeH);
    const overhead = isShort ? 56 : 74;
    const availArtH = Math.max(100, stageH - overhead);
    const panelW = Math.max(210, Math.min(340, Math.floor(effW * (effW < 760 ? 0.42 : 0.39))));
    const gapPx = effW < 760 ? 16 : 28;
    const sidePad = isShort ? 28 : 52;
    const availCardW = effW - sidePad - panelW - gapPx;
    const maxWFromH = Math.floor(availArtH * 0.78 + 14);
    const cardW = Math.max(128, Math.floor(Math.min(availCardW, maxWFromH, isShort ? 226 : 292)));
    const artH = Math.max(108, Math.min(availArtH, Math.floor((cardW - 10) * 1.3)));

    return {
      cardW: `${cardW}px`,
      artH: `${artH}px`,
      panelW: `${panelW}px`,
      stageH: `${Math.min(stageH, artH + overhead)}px`,
      gap: effW < 760 ? "gap-4" : "gap-7",
      cardSize: isShort ? "sm" : "lg",
    } as const;
  })();

  const duelDims = (() => {
    const { w: effW, h: effH } = effViewport;
    const isShort = effH <= 520;
    const headerH = effH <= 460 ? 44 : 56;
    const scoreboardH = isShort ? 24 : 36;
    const mainChromeH = isShort ? 10 : 16;
    // Generous bottom filigree clearance in both normal & fullscreen modes
    const bottomSafeH = isShort ? (isFullscreen ? 36 : 32) : 40;
    const sidePad = isShort ? (isFullscreen ? 36 : 28) : 48;
    const stageH = Math.max(180, effH - headerH - scoreboardH - mainChromeH - bottomSafeH);
    const centerW = Math.max(166, Math.min(268, Math.floor(effW * (isShort ? 0.29 : 0.27))));
    const gapPx = effW < 700 ? 12 : isShort ? 18 : 24;
    const availCardW = (effW - sidePad - centerW - gapPx * 2) / 2;
    const overhead = isShort ? 54 : 72;
    const availArtH = Math.max(96, stageH - overhead);
    const maxWFromH = Math.floor(availArtH * 0.78 + 14);
    const cardW = Math.max(114, Math.floor(Math.min(availCardW, maxWFromH, isShort ? 232 : 284)));
    const artH = Math.max(96, Math.min(availArtH, Math.floor((cardW - 10) * 1.3)));

    return {
      cardW: `${cardW}px`,
      artH: `${artH}px`,
      centerW: `${centerW}px`,
      stageH: `${Math.min(stageH, artH + overhead)}px`,
      gap: effW < 700 ? "gap-3" : isShort ? "gap-[18px]" : "gap-6",
    };
  })();

  // Responsive card dimensions that scale cleanly based on remaining active seats (2 → 6)
  const getSeatDimensions = () => {
    // Mobile / short landscape (effective height <= 520px, real OR CSS-rotated):
    // Compute the exact largest handsome rectangle card that fits both effViewport.w
    // and effViewport.h with full clearance for the scoreboard and lifted bottom bar.
    if (isShortLandscape) {
      const { w: effW, h: effH } = effViewport;
      const gapPx =
        seatCount <= 2 ? 48 : seatCount === 3 ? 32 : seatCount === 4 ? 16 : 10;
      const sidePad = 24;
      const availCardW = (effW - sidePad - gapPx * (seatCount - 1)) / seatCount;

      const headerH = effH <= 460 ? 44 : 48;
      const mainChromeH = 8; // pt-0.5 + pb-1.5 + gap-1
      const scoreboardH = 24;
      // Constant phase- & pot-independent budgets so cards NEVER resize on reveal or ties.
      // (Focused reveal stat strip overlays inside the artwork frame, and POT badge sits in GameHeader.)
      const potH = 0;
      const pillH = 22; // h-5 + mb-0.5 clearance above seat nameplates
      const trayH = 56; // includes top gap above bar so cards stay clear & never resize
      const bottomGapH = 22; // pb-5.5 clearance above bottom filigree
      const cardOverheadH = 44; // seat label(13) + gap(2) + card pad(8) + border(2) + name(19)

      const availArtH =
        effH - headerH - mainChromeH - scoreboardH - potH - pillH - trayH - bottomGapH - cardOverheadH;

      let artH = Math.max(66, Math.floor(Math.min(availArtH - 2, 232)));
      // Give 2–3 player duels slightly wider, bolder cards on wide landscape phones
      const widthRatio = seatCount <= 2 ? 0.96 : seatCount === 3 ? 0.9 : 0.84;
      const maxCap = seatCount <= 2 ? 220 : seatCount === 3 ? 196 : 186;
      const maxWFromH = Math.floor(artH * widthRatio + 16);
      const cardW = Math.max(68, Math.floor(Math.min(availCardW, maxWFromH, maxCap)));

      // If width constrains the card (e.g. 5–6 seats on narrower phones), keep balanced rectangle ratio
      const maxHFromW = Math.floor((cardW - 8) * 1.28);
      artH = Math.max(66, Math.min(artH, maxHFromW));

      return {
        width: `${cardW}px`,
        art: `${artH}px`,
        gap:
          seatCount <= 2
            ? "gap-12"
            : seatCount === 3
              ? "gap-8"
              : seatCount === 4
                ? "gap-4"
                : "gap-2.5",
      };
    }

    if (isDesktopView) {
      // Constant phase-independent artwork heights so cards never resize on reveal
      switch (seatCount) {
        case 2:
          return {
            width: "clamp(200px, min(calc(var(--app-w) * 0.32), calc(var(--app-h) * 0.34)), 302px)",
            art: "clamp(158px, calc(var(--app-h) - 396px), 305px)",
            gap: "gap-8 lg:gap-16",
          };
        case 3:
          return {
            width: "clamp(174px, calc((min(var(--app-w), 1320px) - 104px) / 3), 270px)",
            art: "clamp(144px, calc(var(--app-h) - 406px), 278px)",
            gap: "gap-6 lg:gap-10",
          };
        case 4:
          return {
            width: "clamp(158px, calc((min(var(--app-w), 1360px) - 110px) / 4), 240px)",
            art: "clamp(132px, calc(var(--app-h) - 414px), 254px)",
            gap: "gap-4 lg:gap-7",
          };
        case 5:
          return {
            width: "clamp(144px, calc((min(var(--app-w), 1400px) - 116px) / 5), 220px)",
            art: "clamp(124px, calc(var(--app-h) - 420px), 236px)",
            gap: "gap-3 lg:gap-5",
          };
        default: // 6 players
          return {
            width: "clamp(134px, calc((min(var(--app-w), 1420px) - 116px) / 6), 204px)",
            art: "clamp(118px, calc(var(--app-h) - 426px), 224px)",
            gap: "gap-3 lg:gap-4",
          };
      }
    }

    // Tablet Landscape (768–1023px width, height > 520px) — constant across all phases
    switch (seatCount) {
      case 2:
        return {
          width: "clamp(124px, calc((var(--app-w) - 28px) / 2), 232px)",
          art: "clamp(126px, min(calc(var(--app-w) * 0.48), calc(var(--app-h) - 430px)), 252px)",
          gap: "gap-3 sm:gap-7",
        };
      case 3:
        return {
          width: "clamp(96px, calc((var(--app-w) - 32px) / 3), 204px)",
          art: "clamp(96px, min(calc(var(--app-w) * 0.34), calc(var(--app-h) - 440px)), 220px)",
          gap: "gap-2 sm:gap-5",
        };
      case 4:
        return {
          width: "clamp(76px, calc((var(--app-w) - 34px) / 4), 178px)",
          art: "clamp(74px, min(calc(var(--app-w) * 0.26), calc(var(--app-h) - 450px)), 196px)",
          gap: "gap-1.5 sm:gap-4",
        };
      case 5:
        return {
          width: "clamp(62px, calc((var(--app-w) - 32px) / 5), 146px)",
          art: "clamp(62px, min(calc(var(--app-w) * 0.22), calc(var(--app-h) - 456px)), 166px)",
          gap: "gap-1 sm:gap-3",
        };
      default: // 6 players
        return {
          width: "clamp(52px, calc((var(--app-w) - 36px) / 6), 124px)",
          art: "clamp(52px, min(calc(var(--app-w) * 0.19), calc(var(--app-h) - 462px)), 148px)",
          gap: "gap-1 sm:gap-2.5",
        };
    }
  };

  const seatDims = getSeatDimensions();
  const seatCardSize: "xs" | "sm" = isMobileDuel
    ? "sm"
    : isShortLandscape || seatCount >= 5 || (!isDesktopView && seatCount >= 3)
      ? "xs"
      : "sm";
  const showDepthLayers = seatCount <= 4 || isDesktopView;

  const renderSeatCard = (
    p: (typeof state.players)[number],
    widthOverride?: string,
    artOverride?: string
  ) => {
    const isTurn = p.id === activePlayer?.id;
    const played = state.playedCards[p.id];
    const slotCard = (played ?? p.deck[0])!;
    const remainingCount = p.deck.length + (played ? 1 : 0);

    // In online mode, every player has their own device: show the viewer's own card
    // immediately while opponents' cards stay securely face-down until reveal.
    const isMySeat = Boolean(localPlayerId && p.id === localPlayerId);
    const isLocalControl = !localPlayerId || activePlayer?.id === localPlayerId;
    const isFaceUp =
      (isRevealPhase && Boolean(played)) ||
      ((state.phase === "choosing" || isCountdownPhase) && isTurn && isLocalControl) ||
      (isMySeat && !isTurn);

    const canTap =
      isTurn &&
      state.phase === "turn_intro" &&
      !p.isAI &&
      (!localPlayerId || p.id === localPlayerId);

    const isWinner = isRevealPhase && state.lastResult?.winnerId === p.id;
    const isTied =
      isRevealPhase &&
      Boolean(state.lastResult?.isTie) &&
      state.lastResult?.tiedPlayerIds.includes(p.id);
    const status = isWinner
      ? "winner"
      : isTied
        ? "tie"
        : isRevealPhase && state.lastResult?.winnerId
          ? "loser"
          : "neutral";

    const layers = showDepthLayers
      ? Math.min(3, Math.max(0, Math.floor(remainingCount / 4)))
      : 0;

    const showHighlightRing =
      isTurn &&
      (state.phase === "turn_intro" ||
        state.phase === "ai_thinking" ||
        state.phase === "choosing") &&
      !isRevealPhase;

    // Shade non-turn opponent cards until reveal (keep the viewer's own online card bright & clear)
    const isInactiveShaded = !isTurn && !isRevealPhase && !isMySeat;

    return (
      <motion.div
        layout={!isMobileDuel}
        transition={{ type: "spring", stiffness: 280, damping: 28 }}
        key={p.id}
        className={`relative flex flex-col items-center shrink-0 ${isWinner || isTied ? "z-20" : "z-0"
          } ${isShortLandscape ? "gap-0.5" : "gap-1 sm:gap-1.5"}`}
      >
        {/* Fixed player nameplate */}
        <span
          className={`px-2 sm:px-2.5 lg:px-3.5 py-[1px] sm:py-0.5 lg:py-1 border font-bold uppercase tracking-wider truncate rounded-none max-w-full leading-tight backdrop-blur-[2px] transition-all ${isInactiveShaded ? "opacity-65" : "opacity-100"
            } ${seatCardSize === "xs"
              ? "text-[8px] sm:text-[10px] lg:text-[12px]"
              : "text-[9px] sm:text-xs lg:text-[13px]"
            } ${isWinner || showHighlightRing
              ? isDark
                ? "bg-black/45 border-[#d4af5e]/80 text-[#f7eccb]"
                : "bg-white/55 border-[#9c7426]/80 text-[#0f172a]"
              : isDark
                ? "bg-black/30 border-[#d4af5e]/35 text-[#cbd5e1]"
                : "bg-white/35 border-[#9c7426]/35 text-[#334155]"
            }`}
        >
          {p.name}
        </span>

        <motion.div
          animate={
            isWinner
              ? { y: isShortLandscape ? -2 : -4 }
              : canTap
                ? { y: [0, -3, 0] }
                : { y: 0 }
          }
          transition={
            canTap
              ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
              : { type: "spring", stiffness: 260, damping: 24 }
          }
          onClick={canTap ? onReadyToPeek : undefined}
          role={canTap ? "button" : undefined}
          tabIndex={canTap ? 0 : undefined}
          onKeyDown={
            canTap
              ? (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onReadyToPeek();
                }
              }
              : undefined
          }
          aria-label={canTap ? `Tap to flip ${p.name}'s card` : undefined}
          className={`relative select-none focus:outline-none ${canTap ? "cursor-pointer group" : ""
            }`}
        >
          {/* Physical stack depth layers behind card */}
          {Array.from({ length: layers }).map((_, i) => {
            const offset = (layers - i) * 3;
            return (
              <span
                key={i}
                aria-hidden="true"
                style={{ transform: `translate(${offset}px, ${offset}px)` }}
                className={`pointer-events-none absolute inset-0 border rounded-none ${isDark
                  ? "bg-[#0a1426] border-[#d4af5e]/35"
                  : "bg-[#f8f5ec] border-[#9c7426]/35"
                  }`}
              />
            );
          })}

          {/* Active turn pulsing gold outer halo */}
          {showHighlightRing && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 border border-[#d4af5e] opacity-80 shadow-[0_0_24px_rgba(212,175,94,0.45)]"
            />
          )}

          <CharacterCard
            card={slotCard}
            faceDown={!isFaceUp}
            size={seatCardSize}
            customWidth={widthOverride ?? seatDims.width}
            customArtHeight={artOverride ?? seatDims.art}
            hideStats={!isRevealPhase}
            focusSelectedStat={isRevealPhase}
            highlightedAttribute={isRevealPhase ? state.selectedCategory : null}
            status={status}
            showTagline={false}
          />

          {/* Dark shade scrim over non-turn cards so only the active card stands out */}
          <AnimatePresence>
            {isInactiveShaded && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 bg-black/50 backdrop-blur-[0.5px]"
              />
            )}
          </AnimatePresence>

          {/* Floating "TAP TO FLIP" prompt over active human's face-down stack */}
          <AnimatePresence>
            {canTap && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute inset-x-1 bottom-2 sm:bottom-3 z-20 flex justify-center"
              >
                <span
                  className={`px-2 py-0.5 sm:py-1 border font-extrabold uppercase tracking-[0.12em] rounded-none shadow-md whitespace-nowrap transition-transform group-hover:scale-105 ${seatCardSize === "xs"
                    ? "text-[7px] sm:text-[9px]"
                    : "text-[8.5px] sm:text-[10px]"
                    } ${isDark
                      ? "bg-[#091529]/92 border-[#e6be58] text-[#fff6d6]"
                      : "bg-[#0f172a]/92 border-[#b8923e] text-[#fef9e7]"
                    }`}
                >
                  Tap to Flip
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Subtle card count under seat (viewer's own count opens ordered deck modal) */}
        {myDeckPlayer?.id === p.id ? (
          <button
            type="button"
            onClick={() => setDeckOwnerOpenId(p.id)}
            className={`${isShortLandscape ? "hidden" : "inline-flex"
              } items-center gap-1 text-[9px] sm:text-[11px] lg:text-[13px] font-bold tabular-nums tracking-wide cursor-pointer hover:underline transition-colors ${isDark
                ? "text-[#f0cf7b] hover:text-[#fff6d6]"
                : "text-[#8a6113] hover:text-[#0f172a]"
              }`}
          >
            <span>
              {remainingCount} card{remainingCount === 1 ? "" : "s"}
            </span>
            <span className="opacity-70">• View</span>
          </button>
        ) : (
          <span
            className={`${isShortLandscape ? "hidden" : "block"
              } text-[9px] sm:text-[11px] lg:text-[13px] font-bold tabular-nums tracking-wide ${isDark ? "text-[#cbd5e1]" : "text-[#475569]"
              }`}
          >
            {remainingCount} card{remainingCount === 1 ? "" : "s"}
          </span>
        )}
      </motion.div>
    );
  };

  return (
    <main
      className={`relative z-10 h-full w-full max-w-[1440px] mx-auto flex flex-col overflow-hidden ${isShortLandscape
        ? "px-2 pt-0.5 pb-1.5 gap-1"
        : "px-2 sm:px-6 pt-1 sm:pt-2 pb-2 sm:pb-4 gap-1.5 sm:gap-3 lg:gap-4"
        }`}
    >
      {/* Minimal translucent single-strip scoreboard bar */}
      <section
        aria-label="Players"
        className={`shrink-0 mx-auto max-w-full border rounded-none overflow-hidden backdrop-blur-[2px] ${isShortLandscape ? "w-auto" : "w-full sm:w-auto"
          } ${playersGridClass} ${isDark
            ? "bg-black/26 border-[#d4af5e]/45"
            : "bg-white/26 border-[#9c7426]/40"
          }`}
      >
        {state.players.map((player) => {
          const isRoundWinner =
            isRevealPhase && state.lastResult?.winnerId === player.id;
          const isTied =
            isRevealPhase &&
            Boolean(state.lastResult?.isTie) &&
            state.lastResult?.tiedPlayerIds.includes(player.id);

          return (
            <PlayerProfile
              key={player.id}
              player={player}
              isActive={player.id === state.activePlayerId && !isRevealPhase}
              isRoundWinner={isRoundWinner}
              isTied={isTied}
              compact={playerCount >= 4 || isShortLandscape}
              totalCards={state.totalCardsInPlay}
            />
          );
        })}
      </section>

      {/* Central Pot Notice (hidden on short landscape where header already shows POT badge) */}
      <AnimatePresence>
        {!isShortLandscape && state.pot.length > 0 && !isRevealPhase && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`shrink-0 mx-auto px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-extrabold uppercase tracking-widest rounded-none border ${isDark
              ? "bg-[#091529]/95 border-[#d4af5e]/70 text-[#f0cf7b]"
              : "bg-[#0f172a] border-[#0f172a] text-[#fde047]"
              }`}
          >
            Central Pot: {state.pot.length} Card{state.pot.length > 1 ? "s" : ""}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabletop Stage */}
      <section className="relative flex-1 min-h-0 w-full flex flex-col items-center justify-center">
        {/* === PHYSICAL RIFFLE SHUFFLE & EQUAL DEAL === */}
        {state.phase === "dealing" && (
          <div
            className={`flex flex-col items-center ${isShortLandscape ? "gap-1 pb-2" : "gap-5 sm:gap-8"
              }`}
          >
            <div
              className={
                isShortLandscape
                  ? "scale-[0.58] -my-14"
                  : "scale-[0.76] sm:scale-100"
              }
            >
              <ShuffleDeck
                cardCount={state.totalCardsInPlay}
                size="lg"
                autoPlayOnMount
                dealCount={playerCount}
                onShuffleComplete={handleShuffleComplete}
              />
            </div>
            <div
              className={`shrink-0 text-center border rounded-none backdrop-blur-[3px] ${isShortLandscape ? "px-4 py-1.5" : "px-4 sm:px-5 py-2 sm:py-2.5"
                } ${isDark
                  ? "bg-black/38 border-[#d4af5e]/55"
                  : "bg-white/45 border-[#9c7426]/50"
                }`}
            >
              <p
                className={`${isShortLandscape ? "text-[10px]" : "text-xs"
                  } font-extrabold uppercase tracking-[0.22em] ${isDark ? "text-[#f7eccb]" : "text-[#0f172a]"
                  }`}
              >
                Shuffling &amp; Dealing
              </p>
              <p
                className={`${isShortLandscape ? "text-[9px]" : "text-[11px]"
                  } font-semibold mt-0.5 tabular-nums ${isDark ? "text-[#cbd5e1]" : "text-[#475569]"
                  }`}
              >
                {Math.floor(state.totalCardsInPlay / playerCount)} cards each
                {state.leftoverCards.length > 0
                  ? ` • ${state.leftoverCards.length} left out`
                  : ""}
              </p>
            </div>
          </div>
        )}

        {/* === PERSONAL COCKPIT (Online any-count + Offline 2P on Mobile & Tablet only!) === */}
        {state.phase !== "dealing" && activePlayer && isPersonalStage && personalPlayer && personalCard && (() => {
          const isMyTurn = activePlayer.id === personalPlayer.id;
          const isOfflinePassPlay = !localPlayerId && state.mode === "multi";
          const myPlayed = state.playedCards[personalPlayer.id];
          const myRemaining = personalPlayer.deck.length + (myPlayed ? 1 : 0);
          const canTapMine = isMyTurn && state.phase === "turn_intro" && !personalPlayer.isAI;
          // In online mode & offline vs-AI, show your own card immediately while waiting for opponents/AI.
          // In Pass-and-Play (shared device), keep card face-down on turn_intro until tapped.
          const isMyCardFaceUp =
            (!isOfflinePassPlay && !isMyTurn) ||
            state.phase === "choosing" ||
            isCountdownPhase;
          const opponents = state.players.filter((p) => p.id !== personalPlayer.id);
          const isCompactOpps = opponents.length >= 3;

          const opponentRoster = (
            <div className="w-full flex flex-col gap-1.5">
              <div
                className={`text-[8.5px] sm:text-[10px] font-extrabold uppercase tracking-[0.18em] text-left ${isDark ? "text-[#f0cf7b]/80" : "text-[#8a6113]"
                  }`}
              >
                Opponents ({opponents.length})
              </div>
              <div
                className={`grid gap-1.5 ${isCompactOpps ? "grid-cols-2" : "grid-cols-1"
                  }`}
              >
                {opponents.map((op) => {
                  const isOpTurn = op.id === activePlayer.id;
                  const opCount =
                    op.deck.length + (state.playedCards[op.id] ? 1 : 0);
                  const isOpOut = opCount === 0;
                  return (
                    <div
                      key={op.id}
                      className={`px-2 py-1 sm:py-1.5 border rounded-none flex items-center justify-between gap-1.5 min-w-0 transition-colors ${isOpTurn
                        ? isDark
                          ? "bg-[#d4af5e]/16 border-[#f0cf7b]/80"
                          : "bg-[#9c7426]/12 border-[#8a6113]"
                        : isDark
                          ? "bg-black/32 border-[#d4af5e]/28"
                          : "bg-white/55 border-[#9c7426]/28"
                        } ${isOpOut ? "opacity-45" : ""}`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span
                          style={{ backgroundColor: getAvatarPreset(op.avatarId).color }}
                          className="w-2 h-2 rounded-full shrink-0"
                        />
                        <span
                          className={`text-[9.5px] sm:text-[11px] font-bold truncate ${isDark ? "text-[#f4e7c3]" : "text-[#0f172a]"
                            }`}
                        >
                          {op.name}
                        </span>
                      </span>
                      <span
                        className={`text-[9px] sm:text-[10.5px] font-extrabold tabular-nums shrink-0 ${isOpOut
                          ? isDark
                            ? "text-[#94a3b8]"
                            : "text-[#64748b]"
                          : isOpTurn
                            ? isDark
                              ? "text-[#f0cf7b]"
                              : "text-[#8a6113]"
                            : isDark
                              ? "text-[#cbd5e1]"
                              : "text-[#334155]"
                          }`}
                      >
                        {isOpOut ? "OUT" : `${opCount}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );

          return (
            <div
              className={`w-full h-full min-h-0 flex items-center justify-center ${isShortLandscape
                ? isFullscreen
                  ? "pb-8"
                  : "pb-6"
                : "pb-8"
                }`}
            >
              <div className={`flex items-center justify-center ${onlineDims.gap}`}>
                {/* Left: Player's own giant hero card */}
                <div className="flex flex-col items-center gap-1 sm:gap-1.5 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 border text-[9px] sm:text-[11px] font-extrabold uppercase tracking-[0.14em] rounded-none backdrop-blur-[2px] ${isMyTurn
                        ? isDark
                          ? "bg-[#d4af5e]/22 border-[#f0cf7b] text-[#fff6d6]"
                          : "bg-[#0f172a] border-[#0f172a] text-[#fde047]"
                        : isDark
                          ? "bg-black/38 border-[#d4af5e]/45 text-[#f4e7c3]"
                          : "bg-white/55 border-[#9c7426]/45 text-[#0f172a]"
                        }`}
                    >
                      {isOfflinePassPlay
                        ? personalPlayer.name
                        : `You • ${personalPlayer.name}`}
                    </span>
                  </div>

                  <motion.div
                    animate={canTapMine ? { y: [0, -4, 0] } : { y: 0 }}
                    transition={
                      canTapMine
                        ? { duration: 2.1, repeat: Infinity, ease: "easeInOut" }
                        : { type: "spring", stiffness: 260, damping: 24 }
                    }
                    onClick={canTapMine ? onReadyToPeek : undefined}
                    role={canTapMine ? "button" : undefined}
                    tabIndex={canTapMine ? 0 : undefined}
                    onKeyDown={
                      canTapMine
                        ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onReadyToPeek();
                          }
                        }
                        : undefined
                    }
                    aria-label={canTapMine ? "Tap to flip your card" : undefined}
                    className={`relative select-none focus:outline-none ${canTapMine ? "cursor-pointer group" : ""
                      }`}
                  >
                    {/* Stack depth behind hero card */}
                    {Array.from({
                      length: Math.min(3, Math.max(0, Math.floor(myRemaining / 4))),
                    }).map((_, i, arr) => {
                      const offset = (arr.length - i) * 3;
                      return (
                        <span
                          key={i}
                          aria-hidden="true"
                          style={{ transform: `translate(${offset}px, ${offset}px)` }}
                          className={`pointer-events-none absolute inset-0 border rounded-none ${isDark
                            ? "bg-[#0a1426] border-[#d4af5e]/35"
                            : "bg-[#f8f5ec] border-[#9c7426]/35"
                            }`}
                        />
                      );
                    })}

                    {/* Gold active turn glow halo */}
                    {isMyTurn && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1 border border-[#d4af5e] opacity-85 shadow-[0_0_26px_rgba(212,175,94,0.48)]"
                      />
                    )}

                    <CharacterCard
                      card={personalCard}
                      faceDown={!isMyCardFaceUp}
                      size={onlineDims.cardSize}
                      customWidth={onlineDims.cardW}
                      customArtHeight={onlineDims.artH}
                      hideStats
                      showTagline={false}
                    />

                    {/* Tap to Flip prompt */}
                    <AnimatePresence>
                      {canTapMine && (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="pointer-events-none absolute inset-x-2 bottom-2.5 sm:bottom-4 z-20 flex justify-center"
                        >
                          <span
                            className={`px-3 py-1 border text-[9px] sm:text-[11px] font-extrabold uppercase tracking-[0.14em] rounded-none shadow-lg whitespace-nowrap transition-transform group-hover:scale-105 ${isDark
                              ? "bg-[#091529]/95 border-[#e6be58] text-[#fff6d6]"
                              : "bg-[#0f172a]/95 border-[#b8923e] text-[#fef9e7]"
                              }`}
                          >
                            Tap to Flip
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>

                  <button
                    type="button"
                    onClick={() => setDeckOwnerOpenId(personalPlayer.id)}
                    className={`text-[9.5px] sm:text-[11px] font-bold tabular-nums tracking-wide cursor-pointer hover:underline ${isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"
                      }`}
                  >
                    {myRemaining} card{myRemaining === 1 ? "" : "s"} • View order
                  </button>
                </div>

                {/* Right: Personal Turn / Category Selector / Waiting + Live Opponent Roster */}
                <div
                  style={{ width: onlineDims.panelW, height: onlineDims.stageH }}
                  className="shrink-0 flex flex-col items-center justify-center"
                >
                  <AnimatePresence mode="wait">
                    {state.phase === "choosing" && isMyTurn && topCard ? (
                      <motion.div
                        key={`online-choose-${state.round}`}
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.2 }}
                        className="w-full h-full"
                      >
                        <CategorySelector
                          card={topCard}
                          layout="duel"
                          onSelect={onSelectCategory}
                        />
                      </motion.div>
                    ) : !isMyTurn &&
                      (state.phase === "turn_intro" ||
                        state.phase === "choosing" ||
                        state.phase === "ai_thinking") &&
                      personalCard.code !== "#??" ? (
                      <motion.div
                        key={`personal-peek-locked-${state.round}-${state.phase}`}
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={{ duration: 0.2 }}
                        className="w-full h-full"
                      >
                        <CategorySelector
                          card={personalCard}
                          layout="duel"
                          disabled
                          statusBadge={
                            state.phase === "ai_thinking" || state.phase === "choosing"
                              ? `${activePlayer.name} picking...`
                              : `${activePlayer.name}'s turn`
                          }
                          onSelect={onSelectCategory}
                        />
                      </motion.div>
                    ) : (
                      <motion.div
                        key={`online-status-${state.phase}-${activePlayer.id}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.2 }}
                        className={`relative w-full border rounded-none p-3 sm:p-4 backdrop-blur-[4px] flex flex-col items-center text-center gap-2.5 sm:gap-3.5 ${isDark
                          ? "bg-[#070b14]/78 border-[#d4af5e]/60 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
                          : "bg-white/76 border-[#9c7426]/55 shadow-[0_10px_24px_rgba(15,23,42,0.12)]"
                          }`}
                      >
                        {/* Corner ticks */}
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -top-px -left-px w-2 h-2 border-t border-l ${isDark ? "border-[#f0cf7b]" : "border-[#9c7426]"
                            }`}
                        />
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -top-px -right-px w-2 h-2 border-t border-r ${isDark ? "border-[#f0cf7b]" : "border-[#9c7426]"
                            }`}
                        />
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -bottom-px -left-px w-2 h-2 border-b border-l ${isDark ? "border-[#f0cf7b]" : "border-[#9c7426]"
                            }`}
                        />
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -bottom-px -right-px w-2 h-2 border-b border-r ${isDark ? "border-[#f0cf7b]" : "border-[#9c7426]"
                            }`}
                        />

                        {isCountdownPhase && selectedMeta ? (
                          <div className="flex flex-col items-center gap-1.5">
                            <span
                              className={`px-3 py-0.5 border text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.2em] ${isDark
                                ? "bg-[#091529] border-[#d4af5e]/75 text-[#f4e7c3]"
                                : "bg-[#0f172a] border-[#0f172a] text-white"
                                }`}
                            >
                              {selectedMeta.label}
                            </span>
                            <p
                              className={`text-[10px] sm:text-xs font-bold uppercase tracking-[0.14em] ${isDark ? "text-[#cbd5e1]" : "text-[#475569]"
                                }`}
                            >
                              Revealing all cards...
                            </p>
                          </div>
                        ) : isMyTurn ? (
                          <div className="flex flex-col items-center gap-1">
                            <span
                              style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
                              className={`text-base sm:text-xl font-black uppercase tracking-[0.14em] ${isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"
                                }`}
                            >
                              {isOfflinePassPlay ? `${personalPlayer.name}'s Turn` : "Your Turn"}
                            </span>
                            <p
                              className={`text-[10px] sm:text-xs font-semibold ${isDark ? "text-[#e2e8f0]" : "text-[#334155]"
                                }`}
                            >
                              Tap your card on the left to reveal &amp; pick a category
                            </p>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1.5">
                            <span
                              className={`text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.16em] ${isDark ? "text-[#f7eccb]" : "text-[#0f172a]"
                                }`}
                            >
                              {activePlayer.name}&apos;s Turn
                            </span>
                            <p
                              className={`text-[10px] sm:text-[11px] font-semibold flex items-center gap-1.5 ${isDark ? "text-[#cbd5e1]" : "text-[#475569]"
                                }`}
                            >
                              <span>
                                {state.phase === "choosing"
                                  ? "Selecting a category"
                                  : "Flipping their card"}
                              </span>
                              <span className="inline-flex gap-1">
                                {[0, 1, 2].map((i) => (
                                  <motion.span
                                    key={i}
                                    animate={{ opacity: [0.25, 1, 0.25] }}
                                    transition={{
                                      duration: 0.9,
                                      repeat: Infinity,
                                      delay: i * 0.2,
                                    }}
                                    className={`w-1.5 h-1.5 inline-block rounded-none ${isDark ? "bg-[#f0cf7b]" : "bg-[#0f172a]"
                                      }`}
                                  />
                                ))}
                              </span>
                            </p>
                          </div>
                        )}

                        <span
                          className={`w-full h-px ${isDark ? "bg-[#d4af5e]/25" : "bg-[#9c7426]/25"
                            }`}
                        />

                        {opponentRoster}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          );
        })()}

        {/* === DEDICATED 2-PLAYER VS DUEL STAGE (Online 2P mobile & tablet + Offline 2P reveal) === */}
        {state.phase !== "dealing" && activePlayer && isMobileDuel && !isPersonalStage && (
          <div
            className={`w-full h-full min-h-0 flex items-center justify-center ${
              isShortLandscape ? (isFullscreen ? "pb-8" : "pb-7") : "pb-8"
            }`}
          >
            <div className={`flex items-center justify-center ${duelDims.gap}`}>
              {/* Player 1 Big Fixed Card */}
              {state.players[0] &&
                Boolean(state.playedCards[state.players[0].id] ?? state.players[0].deck[0]) &&
                renderSeatCard(state.players[0], duelDims.cardW, duelDims.artH)}

              {/* Center Duel Control Column (VS / Full Category List / Result + Next) */}
              <div
                style={{ width: duelDims.centerW, height: duelDims.stageH }}
                className="shrink-0 flex flex-col items-center justify-center"
              >
                <AnimatePresence mode="wait">
                  {state.phase === "turn_intro" && (
                    localPlayerId &&
                    activePlayer.id !== localPlayerId &&
                    myOnlineCard &&
                    myOnlineCard.code !== "#??" ? (
                      <motion.div
                        key={`duel-intro-locked-${state.round}`}
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.2 }}
                        className="w-full h-full"
                      >
                        <CategorySelector
                          card={myOnlineCard}
                          layout="duel"
                          disabled
                          statusBadge={`${activePlayer.name}'s turn`}
                          onSelect={onSelectCategory}
                        />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="duel-intro"
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        className={`relative w-full border rounded-none px-3 py-4 backdrop-blur-[4px] flex flex-col items-center text-center gap-2 ${isDark
                          ? "bg-[#070b14]/72 border-[#d4af5e]/55"
                          : "bg-white/68 border-[#9c7426]/50"
                          }`}
                      >
                        <span
                          style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
                          className={`text-xl font-black tracking-[0.22em] ${isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"
                            }`}
                        >
                          VS
                        </span>
                        <span
                          className={`w-10 h-px ${isDark ? "bg-[#d4af5e]/45" : "bg-[#9c7426]/40"
                            }`}
                        />
                        <p
                          className={`text-[10px] font-extrabold uppercase tracking-[0.14em] leading-snug ${isDark ? "text-[#f7eccb]" : "text-[#0f172a]"
                            }`}
                        >
                          {activePlayer.name}&apos;s Turn
                        </p>
                        <p
                          className={`text-[9.5px] font-semibold leading-snug ${isDark ? "text-[#cbd5e1]" : "text-[#475569]"
                            }`}
                        >
                          {!localPlayerId || activePlayer.id === localPlayerId
                            ? "Tap your card to reveal"
                            : `Waiting for ${activePlayer.name}...`}
                        </p>
                      </motion.div>
                    )
                  )}

                  {state.phase === "ai_thinking" && (
                    <motion.div
                      key="duel-ai"
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      className={`w-full border rounded-none px-3 py-4 backdrop-blur-[4px] flex flex-col items-center text-center gap-2 ${isDark
                        ? "bg-[#070b14]/72 border-[#d4af5e]/55"
                        : "bg-white/68 border-[#9c7426]/50"
                        }`}
                    >
                      <Bot
                        className={`w-5 h-5 ${isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"
                          }`}
                      />
                      <p
                        className={`text-[10px] font-extrabold uppercase tracking-[0.14em] ${isDark ? "text-[#f7eccb]" : "text-[#0f172a]"
                          }`}
                      >
                        {activePlayer.name} choosing
                      </p>
                      <span className="flex gap-1.5">
                        {[0, 1, 2].map((i) => (
                          <motion.span
                            key={i}
                            animate={{ opacity: [0.25, 1, 0.25] }}
                            transition={{
                              duration: 0.9,
                              repeat: Infinity,
                              delay: i * 0.2,
                            }}
                            className={`w-1.5 h-1.5 inline-block rounded-none ${isDark ? "bg-[#f0cf7b]" : "bg-[#0f172a]"
                              }`}
                          />
                        ))}
                      </span>
                    </motion.div>
                  )}

                  {state.phase === "choosing" && topCard && (
                    !localPlayerId || activePlayer.id === localPlayerId ? (
                      <motion.div
                        key={`duel-choose-${state.round}`}
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.2 }}
                        className="w-full h-full"
                      >
                        <CategorySelector
                          card={topCard}
                          layout="duel"
                          onSelect={onSelectCategory}
                        />
                      </motion.div>
                    ) : localPlayerId && myOnlineCard && myOnlineCard.code !== "#??" ? (
                      <motion.div
                        key={`duel-wait-locked-${state.round}`}
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="w-full h-full"
                      >
                        <CategorySelector
                          card={myOnlineCard}
                          layout="duel"
                          disabled
                          statusBadge={`${activePlayer.name} picking...`}
                          onSelect={onSelectCategory}
                        />
                      </motion.div>
                    ) : (
                      <motion.div
                        key={`duel-wait-${state.round}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={`w-full border rounded-none px-3 py-4 backdrop-blur-[4px] text-center text-[10px] font-extrabold uppercase tracking-[0.14em] ${isDark
                          ? "bg-[#070b14]/72 border-[#d4af5e]/55 text-[#f7eccb]"
                          : "bg-white/68 border-[#9c7426]/50 text-[#0f172a]"
                          }`}
                      >
                        {activePlayer.name} is selecting...
                      </motion.div>
                    )
                  )}

                  {isCountdownPhase && selectedMeta && (
                    <motion.div
                      key="duel-countdown"
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className={`w-full border rounded-none px-3 py-4 backdrop-blur-[4px] flex flex-col items-center gap-1.5 text-center ${isDark
                        ? "bg-[#070b14]/78 border-[#d4af5e]/65"
                        : "bg-white/74 border-[#9c7426]/55"
                        }`}
                    >
                      <span
                        className={`px-2.5 py-0.5 border text-[9px] font-extrabold uppercase tracking-[0.18em] ${isDark
                          ? "bg-[#091529] border-[#d4af5e]/70 text-[#f4e7c3]"
                          : "bg-[#0f172a] border-[#0f172a] text-white"
                          }`}
                      >
                        {selectedMeta.label}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-[0.16em] ${isDark ? "text-[#cbd5e1]" : "text-[#475569]"
                          }`}
                      >
                        Revealing...
                      </span>
                    </motion.div>
                  )}

                  {state.phase === "reveal" && state.lastResult && (
                    <motion.div
                      key={`duel-result-${state.round}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="w-full flex flex-col items-center gap-2"
                    >
                      {selectedMeta && (
                        <div
                          className={`px-3 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.2em] rounded-none border ${isDark
                            ? "bg-[#091529]/90 border-[#d4af5e]/70 text-[#f4e7c3]"
                            : "bg-[#0f172a] border-[#0f172a] text-white"
                            }`}
                        >
                          {selectedMeta.label}
                        </div>
                      )}
                      <ResultAnnouncement
                        result={state.lastResult}
                        players={state.players}
                        onNext={onNextRound}
                        isFinalRound={isFinalRound}
                        onlyAIRemaining={onlyAIRemaining}
                        canNext={!localPlayerId || canAdvanceOnline}
                        stacked
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Player 2 Big Fixed Card */}
              {state.players[1] &&
                Boolean(state.playedCards[state.players[1].id] ?? state.players[1].deck[0]) &&
                renderSeatCard(state.players[1], duelDims.cardW, duelDims.artH)}
            </div>
          </div>
        )}

        {/* === UNIFIED FIXED-SEAT TABLE (3–6 players mobile + all players tablet/desktop) === */}
        {state.phase !== "dealing" && activePlayer && !isMobileDuel && !isPersonalStage && (
          <div
            className={`w-full h-full min-h-0 flex flex-col items-center ${isShortLandscape
              ? "justify-between gap-1 pt-0 pb-0.5"
              : "justify-center lg:justify-start gap-3 sm:gap-4 pt-1 sm:pt-2 pb-10 sm:pb-14 lg:pb-18"
              }`}
          >
            {/* Reserved top category pill slot (constant height prevents vertical shift on reveal) */}
            <div
              className={`shrink-0 flex items-center justify-center relative z-30 ${isShortLandscape ? "h-5 mb-0.5" : "h-5 sm:h-6"
                }`}
            >
              <AnimatePresence mode="wait">
                {selectedMeta && (isCountdownPhase || isRevealPhase) && (
                  <motion.div
                    key={selectedMeta.key}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className={`px-3 sm:px-3.5 py-0.5 text-[9px] sm:text-[11px] font-extrabold uppercase tracking-[0.2em] rounded-none border ${isDark
                      ? "bg-[#091529]/90 border-[#d4af5e]/70 text-[#f4e7c3]"
                      : "bg-[#0f172a] border-[#0f172a] text-white"
                      }`}
                  >
                    {selectedMeta.label}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Locked Player Seat Positions */}
            <div
              className={`w-full flex items-center justify-center ${isShortLandscape ? "flex-1 min-h-0" : "shrink-0"
                }`}
            >
              <div className={`shrink-0 w-full max-w-fit mx-auto ${seatRowClass} ${seatDims.gap}`}>
                {visiblePlayers.map((p) => renderSeatCard(p))}
              </div>
            </div>

            {/* Persistent bottom action tray (consistent height, lifted clear of bottom bg filigree) */}
            <div
              className={`shrink-0 w-full flex justify-center ${isShortLandscape
                ? "items-end min-h-[44px] pt-2.5 pb-6 px-3"
                : "items-start min-h-[96px] lg:min-h-[92px] pt-3 lg:pt-3.5"
                }`}
            >
              <AnimatePresence mode="wait">
                {state.phase === "turn_intro" && (
                  localPlayerId &&
                  activePlayer.id !== localPlayerId &&
                  myOnlineCard &&
                  myOnlineCard.code !== "#??" ? (
                    <motion.div
                      key={`tray-intro-peek-${state.round}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      className="w-full"
                    >
                      <CategorySelector
                        card={myOnlineCard}
                        layout="bar"
                        compact={isShortLandscape}
                        disabled
                        statusBadge={`Waiting for ${activePlayer.name}`}
                        onSelect={onSelectCategory}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="tray-intro"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className={`px-3.5 sm:px-4 py-1.5 sm:py-2 border text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.16em] rounded-none backdrop-blur-[3px] text-center ${isDark
                        ? "bg-black/32 border-[#d4af5e]/55 text-[#f7eccb]"
                        : "bg-white/40 border-[#9c7426]/50 text-[#0f172a]"
                        }`}
                    >
                      {!localPlayerId || activePlayer.id === localPlayerId
                        ? `${activePlayer.name}'s turn — tap your cards to reveal`
                        : `Waiting for ${activePlayer.name} to flip...`}
                    </motion.div>
                  )
                )}

                {state.phase === "ai_thinking" && (
                  <motion.div
                    key="tray-ai"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className={`px-3.5 sm:px-4 py-1.5 sm:py-2 border text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.16em] rounded-none backdrop-blur-[3px] flex items-center gap-2 ${isDark
                      ? "bg-black/32 border-[#d4af5e]/55 text-[#f7eccb]"
                      : "bg-white/40 border-[#9c7426]/50 text-[#0f172a]"
                      }`}
                  >
                    <Bot
                      className={`w-3.5 h-3.5 ${isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"
                        }`}
                    />
                    <span>{activePlayer.name} choosing</span>
                    <span className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          animate={{ opacity: [0.25, 1, 0.25] }}
                          transition={{
                            duration: 0.9,
                            repeat: Infinity,
                            delay: i * 0.2,
                          }}
                          className={`w-1.5 h-1.5 inline-block rounded-none ${isDark ? "bg-[#f0cf7b]" : "bg-[#0f172a]"
                            }`}
                        />
                      ))}
                    </span>
                  </motion.div>
                )}

                {state.phase === "choosing" && topCard && (
                  !localPlayerId || activePlayer.id === localPlayerId ? (
                    <motion.div
                      key={`tray-choose-${state.round}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.22 }}
                      className="w-full"
                    >
                      <CategorySelector
                        card={topCard}
                        layout="bar"
                        compact={isShortLandscape}
                        onSelect={onSelectCategory}
                      />
                    </motion.div>
                  ) : localPlayerId && myOnlineCard && myOnlineCard.code !== "#??" ? (
                    <motion.div
                      key={`tray-wait-choose-peek-${state.round}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="w-full"
                    >
                      <CategorySelector
                        card={myOnlineCard}
                        layout="bar"
                        compact={isShortLandscape}
                        disabled
                        statusBadge={`${activePlayer.name} selecting...`}
                        onSelect={onSelectCategory}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`tray-wait-choose-${state.round}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className={`px-3.5 sm:px-4 py-1.5 sm:py-2 border text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.16em] rounded-none backdrop-blur-[3px] text-center ${isDark
                        ? "bg-black/32 border-[#d4af5e]/55 text-[#f7eccb]"
                        : "bg-white/40 border-[#9c7426]/50 text-[#0f172a]"
                        }`}
                    >
                      {activePlayer.name} is selecting a category...
                    </motion.div>
                  )
                )}

                {isCountdownPhase && selectedMeta && (
                  <motion.div
                    key="tray-countdown"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className={`px-3.5 sm:px-4 py-1.5 sm:py-2 border text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.16em] rounded-none backdrop-blur-[3px] ${isDark
                      ? "bg-black/32 border-[#d4af5e]/55 text-[#f7eccb]"
                      : "bg-white/40 border-[#9c7426]/50 text-[#0f172a]"
                      }`}
                  >
                    Revealing {selectedMeta.label}...
                  </motion.div>
                )}

                {state.phase === "reveal" && state.lastResult && (
                  <motion.div
                    key={`tray-result-${state.round}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="w-full"
                  >
                    <ResultAnnouncement
                      result={state.lastResult}
                      players={state.players}
                      onNext={onNextRound}
                      isFinalRound={isFinalRound}
                      onlyAIRemaining={onlyAIRemaining}
                      canNext={!localPlayerId || canAdvanceOnline}
                      compact={isShortLandscape}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </section>

      <MyDeckModal
        open={isMyDeckOpen}
        player={myDeckPlayer}
        playedCard={myDeckPlayer ? state.playedCards[myDeckPlayer.id] ?? null : null}
        onRefresh={onRefreshDeck}
        onClose={() => setDeckOwnerOpenId(null)}
      />

      <Countdown
        value={isCountdownPhase ? countdownValue : null}
        category={state.selectedCategory}
      />

      <WinVideoOverlay
        open={showWinVideo}
        sources={activeWinVideo?.sources ?? null}
        winnerName={activeWinVideo?.winnerName ?? ""}
        cardName={activeWinVideo?.cardName ?? ""}
        appMuted={muted}
        onClose={handleCloseWinVideo}
      />
    </main>
  );
}
