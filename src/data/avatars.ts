import type { AvatarPreset } from "@/types/game";

/** Neutral identity emblems — players never get fixed character cards before random shuffling! */
export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: "av-sky", label: "Azure Shield", characterId: "doraemon", color: "#0284c7", bgClass: "from-sky-500 to-blue-700" },
  { id: "av-gold", label: "Royal Crown", characterId: "dorami", color: "#d97706", bgClass: "from-amber-400 to-orange-600" },
  { id: "av-crimson", label: "Crimson Flame", characterId: "gian", color: "#dc2626", bgClass: "from-rose-500 to-red-700" },
  { id: "av-emerald", label: "Emerald Star", characterId: "kibo", color: "#059669", bgClass: "from-emerald-400 to-teal-700" },
  { id: "av-violet", label: "Violet Bolt", characterId: "riruru", color: "#7c3aed", bgClass: "from-violet-500 to-indigo-700" },
  { id: "av-cyan", label: "Ocean Gem", characterId: "suneo", color: "#0891b2", bgClass: "from-cyan-400 to-sky-700" },
  { id: "av-rose", label: "Rose Crest", characterId: "shizuka", color: "#db2777", bgClass: "from-pink-500 to-rose-700" },
  { id: "av-slate", label: "Obsidian Ace", characterId: "nobisuke", color: "#334155", bgClass: "from-slate-600 to-zinc-900" },
];

export const DEFAULT_AI_OPPONENTS = [
  { name: "Jarvis", avatarId: "av-crimson" },
  { name: "Edith", avatarId: "av-emerald" },
  { name: "Friday", avatarId: "av-violet" },
  { name: "Mith", avatarId: "av-gold" },
  { name: "Luth", avatarId: "av-cyan" },
];

export function getAvatarPreset(avatarId: string): AvatarPreset {
  return AVATAR_PRESETS.find((a) => a.id === avatarId) ?? AVATAR_PRESETS[0];
}
