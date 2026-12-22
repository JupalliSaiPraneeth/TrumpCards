"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CartoonBackground } from "@/components/CartoonBackground";
import { GameHeader } from "@/components/GameHeader";
import { HomeScreen } from "@/components/HomeScreen";
import { PlayerSelection } from "@/components/PlayerSelection";
import { OnlineLobby } from "@/components/OnlineLobby";
import { BattleArena } from "@/components/BattleArena";
import { GameOverScreen } from "@/components/GameOverScreen";
import { HowToPlayModal } from "@/components/HowToPlayModal";
import type { ShuffleDeckHandle } from "@/components/ShuffleDeck";
import { ALL_CARD_IMAGE_URLS } from "@/data/characters";
import { useGameState } from "@/hooks/useGameState";
import { useOnlineRoom } from "@/hooks/useOnlineRoom";
import { useAutoFullscreen } from "@/hooks/useAutoFullscreen";
import { useAutoLandscape } from "@/hooks/useAutoLandscape";
import { sound } from "@/lib/sound";
import type { ScreenMode } from "@/types/game";

export default function HomePage() {
  // Automatically enter edge-to-edge fullscreen on mobile & tablet devices
  useAutoFullscreen();

  // Preload all optimized (~25 KB WebP) character portraits once on mount
  useEffect(() => {
    const preloaded: HTMLImageElement[] = ALL_CARD_IMAGE_URLS.map((url) => {
      const img = new window.Image();
      img.decoding = "async";
      img.src = url;
      return img;
    });
    return () => {
      preloaded.length = 0;
    };
  }, []);

  const {
    state,
    settings,
    countdownValue,
    toggleMute,
    toggleTheme,
    goHome,
    openSetup,
    startMatch,
    restartMatch,
    finishDealing,
    readyToPeek,
    selectCategory,
    nextRound,
  } = useGameState();

  const online = useOnlineRoom();
  const [showOnline, setShowOnline] = useState(false);

  const isOnlineActive = showOnline || Boolean(online.session);
  const onlineGameState = online.snapshot?.gameState ?? null;

  const activeScreen: ScreenMode = isOnlineActive
    ? onlineGameState?.screen === "gameover"
      ? "gameover"
      : onlineGameState?.screen === "battle"
      ? "battle"
      : "setup"
    : state.screen;

  const isBattle = activeScreen === "battle";
  useAutoLandscape(isBattle);

  const [rulesOpen, setRulesOpen] = useState(false);
  const [deckModalOpenId, setDeckModalOpenId] = useState<string | null>(null);
  const homeShuffleRef = useRef<ShuffleDeckHandle | null>(null);

  const activeBattleState = isOnlineActive ? onlineGameState : state;
  const headerMyDeckPlayer = (() => {
    if (!isBattle || !activeBattleState || activeBattleState.phase === "dealing") {
      return null;
    }
    if (isOnlineActive && online.session) {
      return (
        activeBattleState.players.find((p) => p.id === online.session!.playerId) ??
        null
      );
    }
    if (activeBattleState.mode === "single") {
      return activeBattleState.players.find((p) => !p.isAI) ?? null;
    }
    const ap = activeBattleState.players.find(
      (p) => p.id === activeBattleState.activePlayerId
    );
    return ap && !ap.isAI ? ap : null;
  })();
  const headerMyCardsCount = headerMyDeckPlayer
    ? headerMyDeckPlayer.deck.length +
      (activeBattleState?.playedCards[headerMyDeckPlayer.id] ? 1 : 0)
    : 0;
  const headerMyCardsLabel = headerMyDeckPlayer
    ? isOnlineActive || activeBattleState?.mode === "single"
      ? `My Cards (${headerMyCardsCount})`
      : `${headerMyDeckPlayer.name} (${headerMyCardsCount})`
    : undefined;

  const bgVariant =
    activeScreen === "battle"
      ? "arena"
      : activeScreen === "gameover"
      ? "victory"
      : "sky";

  const handleGoHome = () => {
    if (isOnlineActive) {
      setShowOnline(false);
      void online.leaveRoom();
      goHome();
      return;
    }
    goHome();
  };

  const handleOpenOnline = () => {
    sound.click();
    setShowOnline(true);
  };

  const handleRestart = () => {
    if (isOnlineActive) {
      if (online.isAdmin) online.restart();
      return;
    }
    restartMatch();
  };

  const onlineCanAdvance = Boolean(
    online.session &&
      onlineGameState &&
      (online.isAdmin ||
        onlineGameState.activePlayerId === online.session.playerId ||
        onlineGameState.lastResult?.winnerId === online.session.playerId)
  );

  return (
    <div
      id="landscape-app-root"
      data-landscape={isBattle ? "true" : "false"}
      className="flex flex-col"
    >
      <CartoonBackground
        variant={bgVariant}
        theme={settings.theme}
        forceLandscape={isBattle}
      />

      <GameHeader
        screen={activeScreen}
        round={
          isOnlineActive ? (onlineGameState?.round ?? 1) : state.round
        }
        potCount={
          isOnlineActive
            ? (onlineGameState?.pot.length ?? 0)
            : state.pot.length
        }
        muted={settings.muted}
        theme={settings.theme}
        onToggleTheme={toggleTheme}
        onToggleMute={toggleMute}
        onOpenRules={() => setRulesOpen(true)}
        onGoHome={handleGoHome}
        onRestart={
          isBattle && (!isOnlineActive || online.isAdmin)
            ? handleRestart
            : undefined
        }
        myCardsCount={headerMyCardsCount}
        myCardsLabel={headerMyCardsLabel}
        onOpenMyCards={
          headerMyDeckPlayer
            ? () => setDeckModalOpenId(headerMyDeckPlayer.id)
            : undefined
        }
      />

      <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
        <AnimatePresence mode="wait">
          {/* === ONLINE MULTIPLAYER FLOW === */}
          {isOnlineActive && !onlineGameState && (
            <motion.div
              key="screen-online-lobby"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-1 min-h-0 flex flex-col overflow-hidden"
            >
              <OnlineLobby
                session={online.session}
                snapshot={online.snapshot}
                error={online.error}
                configWarning={online.configWarning}
                loading={online.loading}
                connected={online.connected}
                isAdmin={online.isAdmin}
                onBack={handleGoHome}
                onCreateRoom={online.createRoom}
                onJoinRoom={online.joinRoom}
                onLeaveRoom={handleGoHome}
                onStartGame={online.startGame}
                onClearError={() => online.setError(null)}
              />
            </motion.div>
          )}

          {isOnlineActive && onlineGameState?.screen === "battle" && (
            <motion.div
              key="screen-online-battle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-1 min-h-0 flex flex-col overflow-hidden"
            >
              <BattleArena
                state={onlineGameState}
                countdownValue={online.countdownValue}
                muted={settings.muted}
                localPlayerId={online.session?.playerId}
                canAdvanceOnline={onlineCanAdvance}
                deckModalOpenId={deckModalOpenId}
                onSetDeckModalOpenId={setDeckModalOpenId}
                onRefreshDeck={online.refreshSnapshot}
                onFinishDealing={() => {}}
                onReadyToPeek={online.flip}
                onSelectCategory={online.selectCategory}
                onNextRound={online.nextRound}
              />
            </motion.div>
          )}

          {isOnlineActive && onlineGameState?.screen === "gameover" && (
            <motion.div
              key="screen-online-gameover"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="flex-1 min-h-0 flex flex-col overflow-hidden"
            >
              <GameOverScreen
                state={onlineGameState}
                onPlayAgain={online.isAdmin ? online.restart : handleGoHome}
                onChangePlayers={handleGoHome}
                onHome={handleGoHome}
              />
            </motion.div>
          )}

          {/* === LOCAL SOLO / PASS-AND-PLAY FLOW === */}
          {!isOnlineActive && state.screen === "home" && (
            <motion.div
              key="screen-home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-1 min-h-0 flex flex-col overflow-hidden"
            >
              <HomeScreen
                onPlay={openSetup}
                onOnline={handleOpenOnline}
                onHowToPlay={() => setRulesOpen(true)}
                shuffleRef={homeShuffleRef}
                onShuffleSound={() => sound.shuffle()}
              />
            </motion.div>
          )}

          {!isOnlineActive && state.screen === "setup" && (
            <motion.div
              key="screen-setup"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-1 min-h-0 flex flex-col overflow-hidden"
            >
              <PlayerSelection
                initialPlayerCount={settings.lastPlayerCount}
                initialAiCount={settings.lastAiCount}
                initialDifficulty={settings.lastDifficulty}
                onBack={goHome}
                onStart={startMatch}
              />
            </motion.div>
          )}

          {!isOnlineActive && state.screen === "battle" && (
            <motion.div
              key="screen-battle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-1 min-h-0 flex flex-col overflow-hidden"
            >
              <BattleArena
                state={state}
                countdownValue={countdownValue}
                muted={settings.muted}
                deckModalOpenId={deckModalOpenId}
                onSetDeckModalOpenId={setDeckModalOpenId}
                onFinishDealing={finishDealing}
                onReadyToPeek={readyToPeek}
                onSelectCategory={selectCategory}
                onNextRound={nextRound}
              />
            </motion.div>
          )}

          {!isOnlineActive && state.screen === "gameover" && (
            <motion.div
              key="screen-gameover"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="flex-1 min-h-0 flex flex-col overflow-hidden"
            >
              <GameOverScreen
                state={state}
                onPlayAgain={restartMatch}
                onChangePlayers={openSetup}
                onHome={goHome}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <HowToPlayModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
}
