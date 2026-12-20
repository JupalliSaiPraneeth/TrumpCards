"use client";

import { useId } from "react";
import Image from "next/image";
import { motion } from "framer-motion";

interface WinnerCrestProps {
  variant: "winner" | "tie";
  size?: "card" | "champion";
}

const SPARKS = [
  { x: -38, y: -6, delay: 0, dur: 1.9 },
  { x: 36, y: -4, delay: 0.45, dur: 2.1 },
  { x: -20, y: 8, delay: 0.9, dur: 1.7 },
  { x: 22, y: 10, delay: 1.25, dur: 2.0 },
  { x: 0, y: -12, delay: 0.65, dur: 1.8 },
];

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
      initial={{ scale: 0.2, y: isChampion ? -24 : -18, rotate: -14, opacity: 0 }}
      animate={{ scale: 1, y: 0, rotate: 0, opacity: 1 }}
      transition={{
        type: "spring",
        stiffness: 240,
        damping: 15,
        delay: isChampion ? 0.1 : 0.06,
      }}
      className={wrapperClass}
      aria-label="Ultimate Winner Badge"
    >
      {/* Expanding golden shockwave ring on entrance */}
      <motion.span
        initial={{ scale: 0.4, opacity: 0.9 }}
        animate={{ scale: isChampion ? 1.85 : 1.55, opacity: 0 }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
        className="absolute inset-4 rounded-full border-2 border-[#fde047]"
      />

      {/* Slowly spinning soft golden aura glow */}
      <motion.span
        animate={{ rotate: 360 }}
        transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
        style={{
          background:
            "conic-gradient(from 0deg, rgba(254,240,138,0.45), transparent 22%, rgba(250,204,21,0.38) 45%, transparent 65%, rgba(254,240,138,0.45))",
        }}
        className="absolute inset-0 rounded-full blur-xl opacity-75"
      />

      {/* Rising golden spark motes */}
      {SPARKS.map((s, idx) => (
        <motion.span
          key={idx}
          style={{
            left: `calc(50% + ${isChampion ? s.x * 1.45 : s.x}px)`,
            top: `calc(50% + ${isChampion ? s.y * 1.2 : s.y}px)`,
          }}
          animate={{
            y: [0, isChampion ? -34 : -22],
            opacity: [0, 1, 0],
            scale: [0.5, 1.25, 0.3],
          }}
          transition={{
            duration: s.dur,
            delay: s.delay,
            repeat: Infinity,
            ease: "easeOut",
          }}
          className="absolute w-1.5 h-1.5 rotate-45 bg-[#fef08a] shadow-[0_0_8px_#facc15]"
        />
      ))}

      {/* Gentle continuous floating breath on /win.png badge */}
      <motion.div
        animate={{
          y: [0, isChampion ? -8 : -5, 0],
          rotate: [-2.5, 2.5, -2.5],
          scale: [1, 1.045, 1],
        }}
        transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        className="relative w-full h-full drop-shadow-[0_10px_22px_rgba(234,179,8,0.58)]"
      >
        <Image
          src={badgeSrc}
          alt={badgeAlt}
          fill
          priority
          sizes={isChampion ? "200px" : "96px"}
          className="object-contain select-none pointer-events-none"
          draggable={false}
        />
      </motion.div>
    </motion.div>
  );
}

