"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { CHARACTER_CARDS } from "@/data/characters";
import { useSiteTheme } from "@/hooks/useSiteTheme";

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    n: "01",
    title: "Equal Deal",
    text: `All ${CHARACTER_CARDS.length} cards are shuffled and dealt equally. Leftover cards stay out of play.`,
  },
  {
    n: "02",
    title: "Pick a Category",
    text: "On your turn, inspect your top card and choose one of its 7 attributes.",
  },
  {
    n: "03",
    title: "Simultaneous Reveal",
    text: "After the 3–2–1 countdown, all active cards flip together. Highest value wins.",
  },
  {
    n: "04",
    title: "Tie Pot & Sudden Death",
    text: "Ties move all played cards into the Central Pot for the next decisive winner. After 3 consecutive ties, Total Card Score breaks the deadlock.",
  },
  {
    n: "05",
    title: "Collect All Cards",
    text: "Winners collect played cards to the bottom of their deck. Last player standing wins.",
  },
];

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  const isDark = useSiteTheme() === "mono";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-[3px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 10, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg max-h-[92dvh] overflow-hidden border shadow-2xl rounded-none p-4 sm:p-6 ${
              isDark
                ? "bg-[#0b1629] border-[#d4af5e]/70"
                : "bg-[#fffef8] border-[#b8923e]/70"
            }`}
          >
            <div
              className={`flex items-center justify-between pb-2.5 mb-2.5 sm:mb-4 border-b ${
                isDark ? "border-[#d4af5e]/35" : "border-[#b8923e]/35"
              }`}
            >
              <h2
                style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
                className={`text-sm sm:text-lg font-bold uppercase tracking-wider ${
                  isDark ? "text-[#f0cf7b]" : "text-[#0f172a]"
                }`}
              >
                How to Play
              </h2>
              <button
                onClick={onClose}
                className={`p-1.5 rounded-none cursor-pointer border transition-colors ${
                  isDark
                    ? "border-[#d4af5e]/70 bg-[#091326] hover:bg-[#152646] text-[#f0cf7b]"
                    : "border-[#b8923e]/70 bg-white hover:bg-[#f5edd8] text-[#0f172a]"
                }`}
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className={`divide-y ${
                isDark ? "divide-white/10" : "divide-[#e2e8f0]"
              }`}
            >
              {STEPS.map((s) => (
                <div key={s.n} className="flex gap-3 py-2 sm:py-2.5">
                  <span
                    className={`text-[11px] sm:text-xs font-extrabold tabular-nums pt-0.5 ${
                      isDark ? "text-[#d4af5e]" : "text-[#8a6113]"
                    }`}
                  >
                    {s.n}
                  </span>
                  <div>
                    <h3
                      className={`text-xs sm:text-sm font-extrabold ${
                        isDark ? "text-[#f8fafc]" : "text-[#0f172a]"
                      }`}
                    >
                      {s.title}
                    </h3>
                    <p
                      className={`text-[11px] sm:text-xs font-medium leading-snug sm:leading-relaxed mt-0.5 ${
                        isDark ? "text-[#cbd5e1]" : "text-[#475569]"
                      }`}
                    >
                      {s.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3.5 sm:mt-5 flex justify-end">
              <button
                onClick={onClose}
                style={
                  isDark
                    ? { backgroundColor: "#f0cf7b", color: "#091326" }
                    : { backgroundColor: "#0f172a", color: "#ffffff" }
                }
                className="px-6 py-2.5 text-xs font-extrabold uppercase tracking-widest rounded-none hover:opacity-92 transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
