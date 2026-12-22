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

  useEffect(() => {
    const sync = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // When CSS auto-rotates mobile/tablet portrait (< 1024px & portrait) into landscape,
      // effective canvas width & height swap!
      const isCssRotated = vh > vw && vw < 1024;
      const effW = isCssRotated ? vh : vw;
      const effH = isCssRotated ? vw : vh;

      setIsMobileView(effW < 768 || effH <= 520);
      setIsDesktopView(effW >= 1024);
      setIsShortLandscape(effH <= 520);
    };
    sync();
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    return () => {
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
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

  // Responsive card dimensions that scale down smoothly as player count grows (2 → 6)
  const getSeatDimensions = () => {
    // Rotated phone / short landscape screens (effective height <= 520px):
    // true playing-card rectangles (~5:7) with clean clearance for the lifted category/next bar.
    if (isShortLandscape) {
      switch (playerCount) {
        case 2:
          return {
            width: "clamp(92px, calc((var(--app-h) - 216px) * 0.72), 156px)",
            art: isRevealPhase
              ? "clamp(66px, calc(var(--app-h) - 262px), 160px)"
              : "clamp(72px, calc(var(--app-h) - 246px), 174px)",
            gap: "gap-6 sm:gap-10",
          };
        case 3:
          return {
            width: "clamp(86px, calc((var(--app-h) - 220px) * 0.70), 146px)",
            art: isRevealPhase
              ? "clamp(62px, calc(var(--app-h) - 266px), 152px)"
              : "clamp(68px, calc(var(--app-h) - 250px), 166px)",
            gap: "gap-4 sm:gap-7",
          };
        case 4:
          return {
            width: "clamp(80px, min(calc((var(--app-w) - 80px) / 4), calc((var(--app-h) - 224px) * 0.68)), 138px)",
            art: isRevealPhase
              ? "clamp(58px, calc(var(--app-h) - 270px), 144px)"
              : "clamp(64px, calc(var(--app-h) - 254px), 156px)",
            gap: "gap-3 sm:gap-5",
          };
        case 5:
          return {
            width: "clamp(74px, min(calc((var(--app-w) - 72px) / 5), calc((var(--app-h) - 228px) * 0.66)), 128px)",
            art: isRevealPhase
              ? "clamp(54px, calc(var(--app-h) - 274px), 134px)"
              : "clamp(60px, calc(var(--app-h) - 258px), 146px)",
            gap: "gap-2.5 sm:gap-4",
          };
        default: // 6 players
          return {
            width: "clamp(68px, min(calc((var(--app-w) - 76px) / 6), calc((var(--app-h) - 232px) * 0.65)), 116px)",
            art: isRevealPhase
              ? "clamp(52px, calc(var(--app-h) - 278px), 124px)"
              : "clamp(56px, calc(var(--app-h) - 262px), 134px)",
            gap: "gap-2 sm:gap-3",
          };
      }
    }

    if (isDesktopView) {
      switch (playerCount) {
        case 2:
          return {
            width: "clamp(180px, min(calc(var(--app-w) * 0.30), calc(var(--app-h) * 0.31)), 268px)",
            art: isRevealPhase
              ? "clamp(112px, calc(var(--app-h) - 442px), 240px)"
              : "clamp(138px, calc(var(--app-h) - 412px), 270px)",
            gap: "gap-8 lg:gap-14",
          };
        case 3:
          return {
            width: "clamp(156px, calc((min(var(--app-w), 1180px) - 110px) / 3), 242px)",
            art: isRevealPhase
              ? "clamp(104px, calc(var(--app-h) - 455px), 220px)"
              : "clamp(124px, calc(var(--app-h) - 425px), 244px)",
            gap: "gap-6 lg:gap-9",
          };
        case 4:
          return {
            width: "clamp(144px, calc((min(var(--app-w), 1220px) - 120px) / 4), 216px)",
            art: isRevealPhase
              ? "clamp(96px, calc(var(--app-h) - 465px), 198px)"
              : "clamp(114px, calc(var(--app-h) - 435px), 222px)",
            gap: "gap-4 lg:gap-6",
          };
        case 5:
          return {
            width: "clamp(132px, calc((min(var(--app-w), 1260px) - 130px) / 5), 198px)",
            art: isRevealPhase
              ? "clamp(90px, calc(var(--app-h) - 472px), 184px)"
              : "clamp(106px, calc(var(--app-h) - 444px), 206px)",
            gap: "gap-3 lg:gap-5",
          };
        default: // 6 players
          return {
            width: "clamp(118px, calc((min(var(--app-w), 1280px) - 140px) / 6), 182px)",
            art: isRevealPhase
              ? "clamp(84px, calc(var(--app-h) - 480px), 172px)"
              : "clamp(98px, calc(var(--app-h) - 452px), 192px)",
            gap: "gap-2.5 lg:gap-3.5",
          };
      }
    }

    // Tablet Landscape (768–1023px width, height > 520px)
    switch (playerCount) {
      case 2:
        return {
          width: "clamp(124px, calc((var(--app-w) - 28px) / 2), 232px)",
          art: isRevealPhase
            ? "clamp(108px, min(calc(var(--app-w) * 0.42), calc(var(--app-h) - 458px)), 224px)"
            : "clamp(126px, min(calc(var(--app-w) * 0.48), calc(var(--app-h) - 430px)), 252px)",
          gap: "gap-3 sm:gap-7",
        };
      case 3:
        return {
          width: "clamp(96px, calc((var(--app-w) - 32px) / 3), 204px)",
          art: isRevealPhase
            ? "clamp(84px, min(calc(var(--app-w) * 0.30), calc(var(--app-h) - 468px)), 196px)"
            : "clamp(96px, min(calc(var(--app-w) * 0.34), calc(var(--app-h) - 440px)), 220px)",
          gap: "gap-2 sm:gap-5",
        };
      case 4:
        return {
          width: "clamp(76px, calc((var(--app-w) - 34px) / 4), 178px)",
          art: isRevealPhase
            ? "clamp(64px, min(calc(var(--app-w) * 0.23), calc(var(--app-h) - 478px)), 176px)"
            : "clamp(74px, min(calc(var(--app-w) * 0.26), calc(var(--app-h) - 450px)), 196px)",
          gap: "gap-1.5 sm:gap-4",
        };
      case 5:
        return {
          width: "clamp(62px, calc((var(--app-w) - 32px) / 5), 146px)",
          art: isRevealPhase
            ? "clamp(54px, min(calc(var(--app-w) * 0.19), calc(var(--app-h) - 486px)), 152px)"
            : "clamp(62px, min(calc(var(--app-w) * 0.22), calc(var(--app-h) - 456px)), 166px)",
          gap: "gap-1 sm:gap-3",
        };
      default: // 6 players
        return {
          width: "clamp(52px, calc((var(--app-w) - 36px) / 6), 124px)",
          art: isRevealPhase
            ? "clamp(46px, min(calc(var(--app-w) * 0.16), calc(var(--app-h) - 492px)), 138px)"
            : "clamp(52px, min(calc(var(--app-w) * 0.19), calc(var(--app-h) - 462px)), 148px)",
          gap: "gap-1 sm:gap-2.5",
        };
    }
  };

  const seatDims = getSeatDimensions();
  const seatCardSize: "xs" | "sm" =
    isShortLandscape || playerCount >= 5 || (!isDesktopView && playerCount >= 3)
      ? "xs"
      : "sm";
  const showDepthLayers = playerCount <= 4 || isDesktopView;

  return (
    <main
      className={`relative z-10 h-full w-full max-w-7xl mx-auto flex flex-col overflow-hidden ${
        isShortLandscape
          ? "px-2 pt-0.5 pb-1.5 gap-1"
          : "px-2 sm:px-6 pt-1 sm:pt-2 pb-2 sm:pb-4 gap-1.5 sm:gap-3"
      }`}
    >
      {/* Minimal translucent single-strip scoreboard bar */}
      <section
        aria-label="Players"
        className={`shrink-0 mx-auto max-w-full border rounded-none overflow-hidden backdrop-blur-[2px] ${
          isShortLandscape ? "w-auto" : "w-full sm:w-auto"
        } ${playersGridClass} ${
          isDark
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

      {/* Central Pot Notice */}
      <AnimatePresence>
        {state.pot.length > 0 && !isRevealPhase && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`shrink-0 mx-auto px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-extrabold uppercase tracking-widest rounded-none border ${
              isDark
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
            className={`flex flex-col items-center ${
              isShortLandscape ? "gap-1 pb-2" : "gap-5 sm:gap-8"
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
              className={`shrink-0 text-center border rounded-none backdrop-blur-[3px] ${
                isShortLandscape ? "px-4 py-1.5" : "px-4 sm:px-5 py-2 sm:py-2.5"
              } ${
                isDark
                  ? "bg-black/38 border-[#d4af5e]/55"
                  : "bg-white/45 border-[#9c7426]/50"
              }`}
            >
              <p
                className={`${
                  isShortLandscape ? "text-[10px]" : "text-xs"
                } font-extrabold uppercase tracking-[0.22em] ${
                  isDark ? "text-[#f7eccb]" : "text-[#0f172a]"
                }`}
              >
                Shuffling &amp; Dealing
              </p>
              <p
                className={`${
                  isShortLandscape ? "text-[9px]" : "text-[11px]"
                } font-semibold mt-0.5 tabular-nums ${
                  isDark ? "text-[#cbd5e1]" : "text-[#475569]"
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

        {/* === UNIFIED FIXED-SEAT TABLE (2–6 players, always horizontal, positions NEVER change!) === */}
        {state.phase !== "dealing" && activePlayer && (
          <div
            className={`w-full h-full min-h-0 flex flex-col items-center ${
              isShortLandscape
                ? "justify-between gap-1 pt-0 pb-0.5"
                : "justify-center lg:justify-start gap-3 sm:gap-4 pt-1 sm:pt-2 pb-10 sm:pb-14 lg:pb-18"
            }`}
          >
            {/* Reserved top category pill slot (collapsed on short landscape when empty) */}
            <div
              className={`shrink-0 flex items-center justify-center ${
                isShortLandscape
                  ? selectedMeta && (isCountdownPhase || isRevealPhase)
                    ? "h-4"
                    : "h-0"
                  : "h-5 sm:h-6"
              }`}
            >
              <AnimatePresence mode="wait">
                {selectedMeta && (isCountdownPhase || isRevealPhase) && (
                  <motion.div
                    key={selectedMeta.key}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className={`px-3 sm:px-3.5 py-0.5 text-[9px] sm:text-[11px] font-extrabold uppercase tracking-[0.2em] rounded-none border ${
                      isDark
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
              className={`w-full flex items-center justify-center ${
                isShortLandscape ? "flex-1 min-h-0" : "shrink-0"
              }`}
            >
            <div className={`shrink-0 w-full max-w-fit mx-auto ${seatRowClass} ${seatDims.gap}`}>
              {state.players.map((p) => {
                const isTurn = p.id === activePlayer.id;
                const played = state.playedCards[p.id];
                const slotCard = played ?? p.deck[0];
                const remainingCount = p.deck.length + (played ? 1 : 0);
                const isOutSeat = !slotCard;

                // In online mode, only the local viewer sees their own card before reveal.
                const isLocalControl = !localPlayerId || activePlayer.id === localPlayerId;
                const isFaceUp =
                  (isRevealPhase && Boolean(played)) ||
                  ((state.phase === "choosing" || isCountdownPhase) && isTurn && isLocalControl);

                const canTap =
                  !isOutSeat &&
                  isTurn &&
                  state.phase === "turn_intro" &&
                  !p.isAI &&
                  (!localPlayerId || p.id === localPlayerId);

                const isWinner =
                  isRevealPhase && state.lastResult?.winnerId === p.id;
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
                  !isOutSeat &&
                  isTurn &&
                  (state.phase === "turn_intro" ||
                    state.phase === "ai_thinking" ||
                    state.phase === "choosing") &&
                  !isRevealPhase;

                // Shade all non-turn cards until reveal so the active card to tap is unmistakable
                const isInactiveShaded = !isOutSeat && !isTurn && !isRevealPhase;

                return (
                  <div
                    key={p.id}
                    className={`flex flex-col items-center shrink-0 transition-opacity duration-300 ${
                      isShortLandscape ? "gap-0.5" : "gap-1 sm:gap-1.5"
                    } ${isOutSeat ? "opacity-45" : "opacity-100"}`}
                  >
                    {/* Fixed player nameplate */}
                    <span
                      className={`px-1.5 sm:px-2.5 py-[1px] sm:py-0.5 border font-bold uppercase tracking-wider truncate rounded-none max-w-full leading-tight backdrop-blur-[2px] transition-all ${
                        isInactiveShaded ? "opacity-65" : "opacity-100"
                      } ${
                        seatCardSize === "xs"
                          ? "text-[8px] sm:text-[10px]"
                          : "text-[10px] sm:text-xs"
                      } ${
                        isWinner || showHighlightRing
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

                    {/* Eliminated placeholder preserves exact positions of remaining players */}
                    {isOutSeat ? (
                      <div
                        style={{ width: seatDims.width }}
                        className={`relative border border-dashed rounded-none flex items-center justify-center ${
                          isDark
                            ? "border-[#d4af5e]/30 bg-black/20"
                            : "border-[#9c7426]/35 bg-white/20"
                        }`}
                      >
                        <div
                          style={{ height: seatDims.art }}
                          className="w-full flex items-center justify-center my-3 sm:my-5"
                        >
                          <span
                            className={`text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.2em] ${
                              isDark ? "text-[#94a3b8]" : "text-[#64748b]"
                            }`}
                          >
                            Out
                          </span>
                        </div>
                      </div>
                    ) : (
                      <motion.div
                        animate={
                          isWinner
                            ? { y: isShortLandscape ? -2 : -4, scale: 1.02 }
                            : canTap
                              ? { y: [0, -3, 0] }
                              : { y: 0, scale: 1 }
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
                        aria-label={
                          canTap ? `Tap to flip ${p.name}'s card` : undefined
                        }
                        className={`relative select-none focus:outline-none ${
                          canTap ? "cursor-pointer group" : ""
                        }`}
                      >
                        {/* Physical stack depth layers behind card */}
                        {Array.from({ length: layers }).map((_, i) => {
                          const offset = (layers - i) * 3;
                          return (
                            <span
                              key={i}
                              aria-hidden="true"
                              style={{
                                transform: `translate(${offset}px, ${offset}px)`,
                              }}
                              className={`pointer-events-none absolute inset-0 border rounded-none ${
                                isDark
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
                          customWidth={seatDims.width}
                          customArtHeight={seatDims.art}
                          hideStats={!isRevealPhase}
                          focusSelectedStat={isRevealPhase}
                          highlightedAttribute={
                            isRevealPhase ? state.selectedCategory : null
                          }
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
                              className="pointer-events-none absolute inset-x-1 bottom-1.5 sm:bottom-3 z-20 flex justify-center"
                            >
                              <span
                                className={`px-2 py-0.5 sm:py-1 border font-extrabold uppercase tracking-[0.12em] rounded-none shadow-md whitespace-nowrap transition-transform group-hover:scale-105 ${
                                  seatCardSize === "xs"
                                    ? "text-[7px] sm:text-[9px]"
                                    : "text-[9px] sm:text-[10px]"
                                } ${
                                  isDark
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
                    )}

                    {/* Subtle card count under seat (viewer's own count opens ordered deck modal) */}
                    {!isOutSeat && myDeckPlayer?.id === p.id ? (
                      <button
                        type="button"
                        onClick={() => setDeckOwnerOpenId(p.id)}
                        className={`${
                          isShortLandscape ? "hidden" : "inline-flex"
                        } items-center gap-1 text-[9px] sm:text-[11px] font-bold tabular-nums tracking-wide cursor-pointer hover:underline transition-colors ${
                          isDark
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
                        className={`${
                          isShortLandscape ? "hidden" : "block"
                        } text-[9px] sm:text-[11px] font-bold tabular-nums tracking-wide ${
                          isDark ? "text-[#cbd5e1]" : "text-[#475569]"
                        }`}
                      >
                        {isOutSeat
                          ? "0 cards"
                          : `${remainingCount} card${remainingCount === 1 ? "" : "s"}`}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            </div>

            {/* Persistent bottom action tray (consistent height, lifted clear of bottom bg filigree) */}
            <div
              className={`shrink-0 w-full flex justify-center ${
                isShortLandscape
                  ? "items-end min-h-[44px] pt-0 pb-0.5 px-2"
                  : "items-start min-h-[96px] lg:min-h-[92px] pt-1"
              }`}
            >
              <AnimatePresence mode="wait">
                {state.phase === "turn_intro" && (
                  <motion.div
                    key="tray-intro"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className={`px-3.5 sm:px-4 py-1.5 sm:py-2 border text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.16em] rounded-none backdrop-blur-[3px] text-center ${
                      isDark
                        ? "bg-black/32 border-[#d4af5e]/55 text-[#f7eccb]"
                        : "bg-white/40 border-[#9c7426]/50 text-[#0f172a]"
                    }`}
                  >
                    {!localPlayerId || activePlayer.id === localPlayerId
                      ? `${activePlayer.name}'s turn — tap your cards to reveal`
                      : `Waiting for ${activePlayer.name} to flip...`}
                  </motion.div>
                )}

                {state.phase === "ai_thinking" && (
                  <motion.div
                    key="tray-ai"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className={`px-3.5 sm:px-4 py-1.5 sm:py-2 border text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.16em] rounded-none backdrop-blur-[3px] flex items-center gap-2 ${
                      isDark
                        ? "bg-black/32 border-[#d4af5e]/55 text-[#f7eccb]"
                        : "bg-white/40 border-[#9c7426]/50 text-[#0f172a]"
                    }`}
                  >
                    <Bot
                      className={`w-3.5 h-3.5 ${
                        isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"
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
                          className={`w-1.5 h-1.5 inline-block rounded-none ${
                            isDark ? "bg-[#f0cf7b]" : "bg-[#0f172a]"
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
                  ) : (
                    <motion.div
                      key={`tray-wait-choose-${state.round}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className={`px-3.5 sm:px-4 py-1.5 sm:py-2 border text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.16em] rounded-none backdrop-blur-[3px] text-center ${
                        isDark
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
                    className={`px-3.5 sm:px-4 py-1.5 sm:py-2 border text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.16em] rounded-none backdrop-blur-[3px] ${
                      isDark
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
