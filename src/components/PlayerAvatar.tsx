"use client";

import { getAvatarPreset } from "@/data/avatars";

interface PlayerAvatarProps {
  avatarId: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

/** Clean minimal color swatch badge (no emblem icons or fixed character portraits). */
export function PlayerAvatar({
  avatarId,
  className = "",
}: PlayerAvatarProps) {
  const preset = getAvatarPreset(avatarId);

  return (
    <div
      className={`w-full h-full bg-gradient-to-br ${preset.bgClass} select-none ${className}`}
      aria-label={preset.label}
    />
  );
}
