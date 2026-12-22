"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  advanceAfterReveal,
  createInitialHomeState,
  createMatchState,
  evaluateRound,
  getFirstTurnPhase,
  selectAICategory,
  startRoundReveal,
} from "@/lib/gameEngine";
import { sound } from "@/lib/sound";
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from "@/lib/storage";
import { THEME_MAP } from "@/data/themes";
import type { AttributeKey, GameSettings, GameState, PlayerConfig, SiteTheme } from "@/types/game";

function applyThemeCssVars(themeId: SiteTheme) {
  if (typeof document === "undefined") return;
  const t = THEME_MAP[themeId] ?? THEME_MAP.classic;
  const root = document.documentElement;
  root.dataset.theme = t.id;
  root.style.setProperty("--surface", t.panelBg);
  root.style.setProperty("--ink", t.id === "classic" ? "#18181b" : t.dark);
  root.style.setProperty("--line", t.border);
  root.style.setProperty("--btn-dark-bg", t.dark);
  root.style.setProperty("--btn-dark-fg", t.darkFg);
  root.style.setProperty("--btn-dark-hover", t.darkHover);
  root.style.setProperty("--btn-dark-border", t.dark);
  root.style.setProperty("--btn-light-bg", t.id === "classic" ? "#ffffff" : t.light);
  root.style.setProperty("--btn-light-fg", t.lightFg);
  root.style.setProperty("--btn-light-border", t.id === "classic" ? "#d4d4d8" : t.dark);
  root.style.setProperty("--btn-light-hover", t.lightHover);
  root.style.setProperty("--panel-bg", t.panelBg);
  root.style.setProperty("--soft-bg", t.softBg);
  root.style.setProperty("--divider", t.divider);
  root.style.setProperty("--muted-text", t.mutedText);
  root.style.setProperty("--title-color", t.titleColor);
  root.style.setProperty("--title-shadow", t.titleShadow);
}

export function useGameState() {
  const [state, setState] = useState<GameState>(createInitialHomeState);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const lastConfigsRef = useRef<PlayerConfig[]>([]);
  const lastAnnouncedRoundRef = useRef<number | null>(null);
  const nextRoundTimerRef = useRef<number | null>(null);

  const clearNextRoundTimer = useCallback(() => {
    if (nextRoundTimerRef.current !== null) {
      window.clearTimeout(nextRoundTimerRef.current);
      nextRoundTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearNextRoundTimer, [clearNextRoundTimer]);

  // Hydrate persisted user preferences asynchronously on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const loaded = loadSettings();
      setSettings(loaded);
      sound.setMuted(loaded.muted);
      applyThemeCssVars(loaded.theme);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Keep CSS theme variables synchronized whenever theme changes
  useEffect(() => {
    applyThemeCssVars(settings.theme);
  }, [settings.theme]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      sound.setMuted(next.muted);
      applyThemeCssVars(next.theme);
      saveSettings(next);
      return next;
    });
  }, []);

  const toggleMute = useCallback(() => {
    updateSettings({ muted: !settings.muted });
  }, [settings.muted, updateSettings]);

  const toggleTheme = useCallback(() => {
    sound.click();
    updateSettings({ theme: settings.theme === "classic" ? "mono" : "classic" });
  }, [settings.theme, updateSettings]);

  const goHome = useCallback(() => {
    sound.click();
    clearNextRoundTimer();
    lastAnnouncedRoundRef.current = null;
    setCountdownValue(null);
    setState(createInitialHomeState());
  }, [clearNextRoundTimer]);

  const openSetup = useCallback(() => {
    sound.click();
    clearNextRoundTimer();
    lastAnnouncedRoundRef.current = null;
    setCountdownValue(null);
    setState((prev) => ({ ...prev, screen: "setup" }));
  }, [clearNextRoundTimer]);

  const startMatch = useCallback(
    (
      configs: PlayerConfig[],
      mode: "single" | "multi",
      aiDifficulty: "easy" | "normal" | "smart",
      playerCount: number,
      aiCount: number
    ) => {
      clearNextRoundTimer();
      lastConfigsRef.current = configs;
      lastAnnouncedRoundRef.current = null;
      updateSettings({
        lastPlayerCount: playerCount,
        lastAiCount: aiCount,
        lastDifficulty: aiDifficulty,
      });
      sound.shuffle();
      setCountdownValue(null);
      setState(createMatchState(configs, mode, aiDifficulty));
    },
    [clearNextRoundTimer, updateSettings]
  );

  const restartMatch = useCallback(() => {
    if (lastConfigsRef.current.length === 0) return;
    clearNextRoundTimer();
    lastAnnouncedRoundRef.current = null;
    sound.shuffle();
    setCountdownValue(null);
    setState((prev) =>
      createMatchState(lastConfigsRef.current, prev.mode, prev.aiDifficulty)
    );
  }, [clearNextRoundTimer]);

  const finishDealing = useCallback(() => {
    sound.flip();
    setState((prev) => (prev.phase === "dealing" ? getFirstTurnPhase(prev) : prev));
  }, []);

  const readyToPeek = useCallback(() => {
    sound.flip();
    setState((prev) =>
      prev.phase === "turn_intro" ? { ...prev, phase: "choosing" } : prev
    );
  }, []);

  const selectCategory = useCallback((key: AttributeKey) => {
    sound.selectCategory();
    setState((prev) => {
      if (prev.phase !== "choosing" && prev.phase !== "ai_thinking") return prev;
      return startRoundReveal(prev, key);
    });
  }, []);

  // Automatically trigger AI thinking -> choice
  useEffect(() => {
    if (state.screen !== "battle" || state.phase !== "ai_thinking") return;
    const active = state.players.find((p) => p.id === state.activePlayerId);
    if (!active || !active.isAI || active.deck.length === 0) return;

    const timer = window.setTimeout(() => {
      const choice = selectAICategory(active.deck[0], state.aiDifficulty);
      selectCategory(choice);
    }, 650);

    return () => window.clearTimeout(timer);
  }, [
    state.screen,
    state.phase,
    state.activePlayerId,
    state.players,
    state.aiDifficulty,
    selectCategory,
  ]);

  // Countdown sequence: 3 -> 2 -> 1 -> 0 ("REVEAL!") -> evaluateRound
  useEffect(() => {
    if (state.screen !== "battle" || state.phase !== "countdown") return;

    const t3 = window.setTimeout(() => {
      setCountdownValue(3);
      sound.countdownTick(3);
    }, 0);

    const t2 = window.setTimeout(() => {
      setCountdownValue(2);
      sound.countdownTick(2);
    }, 340);

    const t1 = window.setTimeout(() => {
      setCountdownValue(1);
      sound.countdownTick(1);
    }, 680);

    const t0 = window.setTimeout(() => {
      setCountdownValue(0);
      sound.countdownTick(0);
      sound.flip();
    }, 1020);

    const tReveal = window.setTimeout(() => {
      setCountdownValue(null);
      setState((prev) => (prev.phase === "countdown" ? evaluateRound(prev) : prev));
    }, 1280);

    return () => {
      window.clearTimeout(t3);
      window.clearTimeout(t2);
      window.clearTimeout(t1);
      window.clearTimeout(t0);
      window.clearTimeout(tReveal);
    };
  }, [state.screen, state.phase, state.round]);

  // Play reveal sound effects cleanly outside state updaters
  useEffect(() => {
    if (state.phase !== "reveal" || !state.lastResult) return;
    if (lastAnnouncedRoundRef.current === state.lastResult.round) return;
    lastAnnouncedRoundRef.current = state.lastResult.round;

    const res = state.lastResult;
    if (res.isTie) {
      sound.tieRound();
    } else {
      const winner = state.players.find((p) => p.id === res.winnerId);
      if (state.mode === "single" && winner?.isAI) {
        sound.loseRound();
      } else {
        sound.winRound();
      }
    }

    if (res.newlyEliminatedIds.length > 0) {
      const elimTimer = window.setTimeout(() => sound.elimination(), 420);
      return () => window.clearTimeout(elimTimer);
    }
  }, [state.phase, state.lastResult, state.players, state.mode]);

  const nextRound = useCallback(() => {
    if (nextRoundTimerRef.current !== null) return;
    sound.collectCards();
    setState((prev) => {
      if (prev.phase !== "reveal") return prev;
      return { ...prev, phase: "collecting" };
    });

    nextRoundTimerRef.current = window.setTimeout(() => {
      nextRoundTimerRef.current = null;
      setState((prev) => {
        if (prev.phase !== "collecting") return prev;
        return advanceAfterReveal(prev);
      });
    }, 220);
  }, []);

  // Victory sound when entering game over screen
  useEffect(() => {
    if (state.screen === "gameover") {
      sound.victory();
    }
  }, [state.screen]);

  return {
    state,
    settings,
    countdownValue: state.phase === "countdown" ? countdownValue : null,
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
  };
}
