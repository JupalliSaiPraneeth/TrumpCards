"use client";

import { useId } from "react";
import Image from "next/image";
import { motion } from "framer-motion";

interface WinnerCrestProps {
  variant: "winner" | "tie";
  size?: "card" | "champion";
}

/**
 * Displays:
 * - size="card" (round winner): /public/roundwin-clean.png
 * - size="champion" (ultimate match winner): /public/win-clean.png
 * with golden aura, shockwave pulse, spring bounce, gentle float, and spark motes.
 */
export function WinnerCrest({
  variant,
  size = "card",
}: WinnerCrestProps) {
  const uid = useId().replace(/:/g, "");
  const goldGrad = `crestGold-${uid}`;

  if (variant === "tie") {
    return (
      <motion.div
        initial={{ scale: 0.4, y: -10, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 280, damping: 18 }}
        className="pointer-events-none absolute -top-5 -right-5 z-30 backface-hidden flex flex-col items-center"
        aria-label="Tie"
      >
        <svg
          width="74"
          height="46"
          viewBox="0 0 74 46"
          className="drop-shadow-[0_4px_12px_rgba(245,158,11,0.55)]"
        >
          <defs>
            <linearGradient id={goldGrad} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <path d="M18 36 L56 8" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M56 36 L18 8" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
          <polygon
            points="37,4 54,23 37,42 20,23"
            fill="#14110b"
            stroke={`url(#${goldGrad})`}
            strokeWidth="2.4"
          />
          <text
            x="37"
            y="26.5"
            textAnchor="middle"
            fill="#fde68a"
            fontSize="9"
            fontWeight="900"
            letterSpacing="1.6"
            fontFamily="var(--font-cinzel), Georgia, serif"
          >
            TIE
          </text>
        </svg>
      </motion.div>
    );
  }

  const isChampion = size === "champion";
  const badgeSrc = isChampion ? "/win-clean.png" : "/roundwin-clean.png";
  const badgeAlt = isChampion ? "Ultimate champion badge" : "Round winner badge";

  if (isChampion) {
    return (
      <div
        className="relative w-52 h-32 sm:w-72 sm:h-40 mx-auto flex items-center justify-center select-none pointer-events-none"
        aria-label="Ultimate Winner Badge"
      >
        {/* Static soft golden backlight halo */}
        <span
          className="absolute inset-x-4 inset-y-2 rounded-full blur-2xl opacity-55"
          style={{
            background:
              "radial-gradient(circle, rgba(250,204,21,0.55) 0%, rgba(250,204,21,0.18) 50%, transparent 75%)",
          }}
        />
        <div className="relative w-full h-full drop-shadow-[0_10px_24px_rgba(234,179,8,0.45)]">
          <Image
            src={badgeSrc}
            alt={badgeAlt}
            fill
            priority
            sizes="300px"
            className="object-contain select-none pointer-events-none"
            draggable={false}
          />
        </div>
      </div>
    );
  }

  const wrapperClass =
    "pointer-events-none absolute -top-4 -right-3 sm:-top-6 sm:-right-6 z-30 backface-hidden w-12 h-12 sm:w-20 sm:h-20 flex items-center justify-center select-none";

  return (
    <motion.div
      initial={{ scale: 0.72, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{
        duration: 0.38,
        ease: [0.16, 1, 0.3, 1],
        delay: 0.08,
      }}
      className={wrapperClass}
      aria-label="Round Winner Badge"
    >
      {/* Expanding golden shockwave ring on reveal */}
      <motion.span
        initial={{ scale: 0.55, opacity: 0.85 }}
        animate={{ scale: 1.5, opacity: 0 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
        className="absolute inset-4 rounded-full border-2 border-[#fde047]"
      />

      {/* Static soft golden backlight halo */}
      <span
        style={{
          background:
            "radial-gradient(circle, rgba(250,204,21,0.48) 0%, rgba(250,204,21,0.16) 52%, transparent 76%)",
        }}
        className="absolute inset-0 rounded-full blur-lg opacity-80"
      />

      {/* Badge firmly anchored to the card corner with zero idle movement */}
      <div className="relative w-full h-full drop-shadow-[0_6px_14px_rgba(234,179,8,0.5)]">
        <Image
          src={badgeSrc}
          alt={badgeAlt}
          fill
          priority
          sizes="96px"
          className="object-contain select-none pointer-events-none"
          draggable={false}
        />
      </div>
    </motion.div>
  );
}

