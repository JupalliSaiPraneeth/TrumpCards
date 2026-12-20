import type { SiteTheme } from "@/types/game";

export interface ThemeDefinition {
  id: SiteTheme;
  name: string;
  dark: string;
  darkHover: string;
  darkFg: string;
  light: string;
  lightHover: string;
  lightFg: string;
  panelBg: string;
  softBg: string;
  border: string;
  divider: string;
  mutedText: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  arenaTop: string;
  arenaMid: string;
  arenaBottom: string;
  cloudFill: string;
  cloudBackFill: string;
  hillBack: string;
  hillFront: string;
  outline: string;
  iconFill: string;
  iconAccent: string;
  titleColor: string;
  titleShadow: string;
  rayColor: string;
}

export const THEME_LIST: ThemeDefinition[] = [
  {
    id: "classic",
    name: "Classic",
    dark: "#18181b",
    darkHover: "#27272a",
    darkFg: "#ffffff",
    light: "#38bdf8",
    lightHover: "#fafafa",
    lightFg: "#18181b",
    panelBg: "#ffffff",
    softBg: "#f4f4f5",
    border: "#d4d4d8",
    divider: "#f4f4f5",
    mutedText: "#71717a",
    skyTop: "#0284c7",
    skyMid: "#38bdf8",
    skyBottom: "#bae6fd",
    arenaTop: "#0ea5e9",
    arenaMid: "#38bdf8",
    arenaBottom: "#0284c7",
    cloudFill: "#ffffff",
    cloudBackFill: "#f0f9ff",
    hillBack: "#4ade80",
    hillFront: "#22c55e",
    outline: "#14213d",
    iconFill: "#ffd600",
    iconAccent: "#ff3b5c",
    titleColor: "#ffffff",
    titleShadow: "#14213d",
    rayColor: "rgba(255,255,255,0.55)",
  },
  {
    id: "mono",
    name: "Black & White",
    dark: "#111111",
    darkHover: "#2b2b2b",
    darkFg: "#ffffff",
    light: "#ffffff",
    lightHover: "#f4f4f5",
    lightFg: "#111111",
    panelBg: "#ffffff",
    softBg: "#f4f4f5",
    border: "#111111",
    divider: "#e4e4e7",
    mutedText: "#52525b",
    skyTop: "#111111",
    skyMid: "#52525b",
    skyBottom: "#f4f4f5",
    arenaTop: "#18181b",
    arenaMid: "#52525b",
    arenaBottom: "#e4e4e7",
    cloudFill: "#ffffff",
    cloudBackFill: "#e4e4e7",
    hillBack: "#3f3f46",
    hillFront: "#111111",
    outline: "#111111",
    iconFill: "#ffffff",
    iconAccent: "#a1a1aa",
    titleColor: "#ffffff",
    titleShadow: "#111111",
    rayColor: "rgba(255,255,255,0.35)",
  },
];

export const THEME_MAP: Record<SiteTheme, ThemeDefinition> = {
  classic: THEME_LIST[0],
  mono: THEME_LIST[1],
};

export function isSiteTheme(value: unknown): value is SiteTheme {
  return value === "classic" || value === "mono";
}
