"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CartoonBackground } from "@/components/CartoonBackground";
import { GameHeader } from "@/components/GameHeader";
import { HomeScreen } from "@/components/HomeScreen";
import { PlayerSelection } from "@/components/PlayerSelection";
import { BattleArena } from "@/components/BattleArena";
import { GameOverScreen } from "@/components/GameOverScreen";
import { HowToPlayModal } from "@/components/HowToPlayModal";
import type { ShuffleDeckHandle } from "@/components/ShuffleDeck";
import { useGameState } from "@/hooks/useGameState";
import { useAutoLandscape } from "@/hooks/useAutoLandscape";
import { sound } from "@/lib/sound";

export default function HomePage() {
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

  const isBattle = state.screen === "battle";
  useAutoLandscape(isBattle);

  const [rulesOpen, setRulesOpen] = useState(false);
  const homeShuffleRef = useRef<ShuffleDeckHandle | null>(null);

  const bgVariant =
    state.screen === "battle"
      ? "arena"
      : state.screen === "gameover"
      ? "victory"
      : "sky";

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
        screen={state.screen}
        round={state.round}
        potCount={state.pot.length}
        muted={settings.muted}
        theme={settings.theme}
        onToggleTheme={toggleTheme}
        onToggleMute={toggleMute}
        onOpenRules={() => setRulesOpen(true)}
        onGoHome={goHome}
        onRestart={state.screen === "battle" ? restartMatch : undefined}
      />

      <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
        <AnimatePresence mode="wait">
          {state.screen === "home" && (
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
                onHowToPlay={() => setRulesOpen(true)}
                shuffleRef={homeShuffleRef}
                onShuffleSound={() => sound.shuffle()}
              />
            </motion.div>
          )}

          {state.screen === "setup" && (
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

          {state.screen === "battle" && (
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
                onFinishDealing={finishDealing}
                onReadyToPeek={readyToPeek}
                onSelectCategory={selectCategory}
                onNextRound={nextRound}
              />
            </motion.div>
          )}

          {state.screen === "gameover" && (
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
