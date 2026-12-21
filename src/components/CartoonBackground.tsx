"use client";

import Image from "next/image";
import type { SiteTheme } from "@/types/game";

interface CartoonBackgroundProps {
  variant?: "sky" | "arena" | "victory";
  theme?: SiteTheme;
  forceLandscape?: boolean;
}

/**
 * Full-bleed responsive theme backgrounds:
 * - Portrait mobile (< md when not in landscape battle): /mobileblack-clean.png & /mobilelight-clean.png
 * - Landscape battle & Tablet/Desktop (>= md): /black-clean.png & /light-clean.png
 */
export function CartoonBackground({
  theme = "classic",
  forceLandscape = false,
}: CartoonBackgroundProps) {
  const isDark = theme === "mono";
  const desktopSrc = isDark ? "/black-clean.png" : "/light-clean.png";
  const mobileSrc = isDark ? "/mobileblack-clean.png" : "/mobilelight-clean.png";

  return (
    <div
      className={`fixed inset-0 z-0 overflow-hidden pointer-events-none transition-colors duration-300 ${
        isDark ? "bg-[#0a0a0a]" : "bg-[#dbeafe]"
      }`}
      aria-hidden="true"
    >
      {/* Portrait mobile background (Home, Setup, Game Over on < 768px) */}
      {!forceLandscape && (
        <Image
          key={`mobile-${mobileSrc}`}
          src={mobileSrc}
          alt={isDark ? "Dark mobile background" : "Light mobile background"}
          fill
          priority
          sizes="100vw"
          className="md:hidden object-cover object-center select-none"
          draggable={false}
        />
      )}

      {/* Landscape battle / Tablet / Laptop / Large Monitor background */}
      <Image
        key={`desktop-${desktopSrc}`}
        src={desktopSrc}
        alt={isDark ? "Dark theme background" : "Light theme background"}
        fill
        priority
        sizes="100vw"
        className={`${forceLandscape ? "block" : "hidden md:block"} object-cover object-center select-none`}
        draggable={false}
      />

      {/* Subtle scrim so title, cards, and UI controls stay crisp */}
      <div
        className={`absolute inset-0 ${
          isDark ? "bg-black/20" : "bg-white/10"
        }`}
      />
    </div>
  );
}
