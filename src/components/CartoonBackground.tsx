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
 * - Orientation-matched so the ornate border frame never gets cropped in fullscreen
 *   on any mobile, tablet, laptop, or monitor aspect ratio.
 * - Portrait viewports (when not in forced-landscape battle): /mobileblack-clean.png & /mobilelight-clean.png
 * - Landscape viewports & active Battle mode: /black-clean.png & /light-clean.png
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
      className={`absolute inset-0 z-0 overflow-hidden pointer-events-none transition-colors duration-300 ${
        isDark ? "bg-[#090b17]" : "bg-[#e5d2ad]"
      }`}
      aria-hidden="true"
    >
      {/* Portrait background (mobile & tablet portrait on Home, Setup, Lobby, Game Over) */}
      {!forceLandscape && (
        <Image
          key={`portrait-${mobileSrc}`}
          src={mobileSrc}
          alt={isDark ? "Dark portrait background" : "Light portrait background"}
          fill
          priority
          sizes="(orientation: portrait) 100vw, 1px"
          className="hidden portrait:block object-fill select-none"
          draggable={false}
        />
      )}

      {/* Landscape background (Battle mode, landscape mobile/tablet, Laptop, Desktop, Ultrawide) */}
      <Image
        key={`landscape-${desktopSrc}`}
        src={desktopSrc}
        alt={isDark ? "Dark theme background" : "Light theme background"}
        fill
        priority
        sizes={forceLandscape ? "100vw" : "(orientation: landscape) 100vw, 1px"}
        className={`${forceLandscape ? "block" : "hidden landscape:block"} object-fill select-none`}
        draggable={false}
      />

      {/* Subtle scrim so title, cards, and UI controls stay crisp */}
      <div
        className={`absolute inset-0 ${
          isDark ? "bg-black/15" : "bg-white/10"
        }`}
      />
    </div>
  );
}
