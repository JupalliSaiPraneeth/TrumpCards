import { isSiteTheme } from "@/data/themes";
import type { GameSettings } from "@/types/game";

const SETTINGS_KEY = "doraemon_card_battle_settings_v1";

export const DEFAULT_SETTINGS: GameSettings = {
  muted: false,
  theme: "classic",
  lastPlayerCount: 1,
  lastAiCount: 3,
  lastDifficulty: "normal",
};

export function loadSettings(): GameSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      muted: Boolean(parsed.muted),
      theme: isSiteTheme(parsed.theme) ? parsed.theme : "classic",
      lastPlayerCount:
        typeof parsed.lastPlayerCount === "number"
          ? Math.max(1, Math.min(6, parsed.lastPlayerCount))
          : 1,
      lastAiCount:
        typeof parsed.lastAiCount === "number"
          ? Math.max(1, Math.min(5, parsed.lastAiCount))
          : 3,
      lastDifficulty:
        parsed.lastDifficulty === "easy" ||
        parsed.lastDifficulty === "normal" ||
        parsed.lastDifficulty === "smart"
          ? parsed.lastDifficulty
          : "normal",
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}
