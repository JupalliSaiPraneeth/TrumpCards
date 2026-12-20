"use client";

import Image from "next/image";
import type { SiteTheme } from "@/types/game";

interface CartoonBackgroundProps {
  variant?: "sky" | "arena" | "victory";
  theme?: SiteTheme;
}

/**
 * Full-bleed responsive theme backgrounds:
 * - Mobile (< md): /mobileblack-clean.png (dark) and /mobilelight-clean.png (light)
 * - Desktop/Tablet (>= md): /black-clean.png (dark) and /light-clean.png (light)
 */
export function CartoonBackground({
  theme = "classic",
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
      {/* Mobile background (< 768px) */}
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

      {/* Tablet / Laptop / Large Monitor background (>= 768px) */}
      <Image
        key={`desktop-${desktopSrc}`}
        src={desktopSrc}
        alt={isDark ? "Dark theme background" : "Light theme background"}
        fill
        priority
        sizes="100vw"
        className="hidden md:block object-cover object-center select-none"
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
