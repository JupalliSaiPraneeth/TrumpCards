"use client";

import { AnimatePresence, motion } from "framer-motion";

interface ComicBurstProps {
  word: string | null;
  color?: string;
  size?: "sm" | "md" | "lg";
}

export function ComicBurst({
  word,
  color = "#ffd600",
  size = "md",
}: ComicBurstProps) {
  const sizeClass =
    size === "lg"
      ? "w-44 h-44 text-4xl"
      : size === "sm"
      ? "w-24 h-24 text-xl"
      : "w-32 h-32 text-2xl";

  return (
    <AnimatePresence>
      {word && (
        <motion.div
          key={word}
          initial={{ scale: 0, rotate: -22, opacity: 0 }}
          animate={{ scale: [0, 1.2, 1], rotate: [-22, 8, -4], opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className={`relative flex items-center justify-center pointer-events-none select-none ${sizeClass}`}
        >
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-0 w-full h-full drop-shadow-[4px_4px_0_#14213d]"
          >
            <path
              d="M60 4 L71 26 L94 12 L88 37 L116 42 L95 58 L113 80 L86 81 L88 108 L65 93 L50 116 L43 90 L16 100 L27 74 L4 62 L28 48 L14 23 L42 32 Z"
              fill={color}
              stroke="#14213d"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
          </svg>
          <span className="relative z-10 font-display font-black tracking-wide text-[#ff2e4c] comic-text-stroke -rotate-6">
            {word}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
