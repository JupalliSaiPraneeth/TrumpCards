"use client";

import { motion } from "framer-motion";
import { CardBackDesign } from "./CardBackDesign";

interface CardDeckProps {
  count: number;
  label?: string;
  size?: "sm" | "md";
  highlight?: boolean;
}

/** Crisp sharp-edged card stack with classic diamond-lattice card back. */
export function CardDeck({
  count,
  label,
  size = "sm",
  highlight = false,
}: CardDeckProps) {
  const layers = Math.min(6, Math.max(0, count));
  const dims = size === "md" ? "w-[86px] h-[122px]" : "w-[44px] h-[62px]";

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className={`relative ${dims}`}>
        {count === 0 ? (
          <div className="w-full h-full rounded-none border border-dashed border-[#a1a1aa] bg-white/50 flex items-center justify-center text-[11px] font-bold text-[#71717a]">
            0
          </div>
        ) : (
          Array.from({ length: layers }).map((_, i) => {
            const offset = i * 1.4;
            const isTop = i === layers - 1;
            return (
              <motion.div
                key={i}
                animate={highlight && isTop ? { y: [-offset, -offset - 5, -offset] } : {}}
                transition={{ duration: 0.45 }}
                style={{ transform: `translate(0px, -${offset}px)` }}
                className={`absolute inset-0 rounded-none bg-white border border-[#d4d4d8] p-[3px] ${i === 0 ? "shadow-[0_4px_12px_rgba(0,0,0,0.09)]" : ""
                  }`}
              >
                <CardBackDesign compact />
                {isTop && (
                  <div className="absolute inset-0 flex items-end justify-center pb-1">
                    <span className="px-1.5 py-0.5 bg-white border border-[#18181b] text-[10px] font-extrabold text-[#18181b] tabular-nums rounded-none shadow-sm">
                      {count}
                    </span>
                  </div>
                )}
              </motion.div>
            );
          })
        )}
      </div>
      {label && (
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#52525b]">
          {label}
        </span>
      )}
    </div>
  );
}
