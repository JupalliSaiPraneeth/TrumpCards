import type { CharacterId } from "@/types/game";

/** Round-win celebration videos keyed by CharacterId (exact Cloudinary URLs). */
export const CHARACTER_WIN_VIDEOS: Partial<Record<CharacterId, string>> = {
  doraemon:
    "https://res.cloudinary.com/dyn73zhlg/video/upload/v1797753570/doreamon_i54swa.mov",
  nobita:
    "https://res.cloudinary.com/dyn73zhlg/video/upload/v1797753600/nobita_eyamp0.mov",
  shizuka:
    "https://res.cloudinary.com/dyn73zhlg/video/upload/v1797753616/shizuka_jz1vwk.mov",
  suneo:
    "https://res.cloudinary.com/dyn73zhlg/video/upload/v1797753625/sunio_m1aanq.mov",
  gian:
    "https://res.cloudinary.com/dyn73zhlg/video/upload/v1797753589/gian_mgfu11.mov",
  dorami:
    "https://res.cloudinary.com/dyn73zhlg/video/upload/v1797753570/doreami_cbu77m.mov",
};

export interface WinVideoSources {
  mp4Url: string;
  movUrl: string;
}

/**
 * Returns both an H.264 MP4 Cloudinary transcode (for universal browser support)
 * and the original MOV URL as fallback.
 */
export function getWinVideoSources(
  characterId: CharacterId
): WinVideoSources | null {
  const movUrl = CHARACTER_WIN_VIDEOS[characterId];
  if (!movUrl) return null;

  const mp4Url = movUrl.includes("/video/upload/")
    ? movUrl.replace("/video/upload/", "/video/upload/f_mp4/")
    : movUrl;

  return { mp4Url, movUrl };
}
