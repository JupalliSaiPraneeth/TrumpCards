"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import gsap from "gsap";
import { CardBackDesign } from "./CardBackDesign";

export interface ShuffleDeckHandle {
  triggerShuffle: () => void;
}

interface ShuffleDeckProps {
  cardCount?: number;
  size?: "sm" | "md" | "lg";
  autoPlayOnMount?: boolean;
  dealCount?: number; // When > 0, deals face-down cards outward after shuffling
  onShuffleStart?: () => void;
  onShuffleComplete?: () => void;
  onStageChange?: (stage: string) => void;
  interactive?: boolean;
}

const DIMS = {
  sm: { w: 100, h: 142 },
  md: { w: 132, h: 188 },
  lg: { w: 204, h: 292 },
};

/**
 * Simple, smooth classic riffle card shuffle using GPU transforms.
 * Keeps all cards face-down (/backsidecard.png) with sharp zero border-radius.
 */
export const ShuffleDeck = forwardRef<ShuffleDeckHandle, ShuffleDeckProps>(
  function ShuffleDeck(
    {
      cardCount = 26,
      size = "md",
      autoPlayOnMount = false,
      dealCount = 0,
      onShuffleStart,
      onShuffleComplete,
      onStageChange,
      interactive = false,
    },
    ref
  ) {
    const visibleCount = Math.min(26, Math.max(4, cardCount));
    const stackRef = useRef<HTMLDivElement | null>(null);
    const tlRef = useRef<gsap.core.Timeline | null>(null);
    const [isBusy, setIsBusy] = useState(false);

    const runShuffle = useCallback(
      (withDeal: boolean) => {
        const stack = stackRef.current;
        if (!stack) return;

        tlRef.current?.kill();
        setIsBusy(true);
        onShuffleStart?.();
        onStageChange?.("Shuffling Cards");

        const nodes = Array.from(
          stack.querySelectorAll<HTMLDivElement>("[data-shuffle-card]")
        );
        const total = nodes.length;
        const half = Math.floor(total / 2);
        const isMobile = typeof window !== "undefined" && window.innerWidth < 520;
        const splitDist =
          (size === "lg" ? 96 : size === "sm" ? 46 : 64) * (isMobile ? 0.65 : 1);

        nodes.forEach((el, i) => {
          gsap.set(el, {
            x: 0,
            y: -i * 0.3,
            rotation: 0,
            scale: 1,
            opacity: 1,
            zIndex: i,
          });
        });

        const tl = gsap.timeline({
          onComplete: () => {
            setIsBusy(false);
            onStageChange?.("");
            onShuffleComplete?.();
          },
        });
        tlRef.current = tl;

        // Clean classic split → interleave riffle (2 quick passes) → square up
        for (let pass = 0; pass < 2; pass += 1) {
          tl.to(nodes, {
            x: (i) => (i < half ? -splitDist : splitDist),
            rotation: (i) => (i < half ? -2.5 : 2.5),
            duration: 0.24,
            ease: "power2.out",
          }).to(nodes, {
            x: 0,
            y: (i) => -i * 0.3,
            rotation: 0,
            duration: 0.22,
            stagger: {
              amount: 0.26,
              from: "edges",
            },
            ease: "power2.inOut",
          });
        }

        // Optional simple deal outward (face-down) to every player
        if (withDeal && dealCount > 0) {
          const distX = (size === "lg" ? 210 : 150) * (isMobile ? 0.62 : 1);
          const distY = (size === "lg" ? 125 : 95) * (isMobile ? 0.62 : 1);
          tl.call(() => onStageChange?.("Dealing Cards")).to(nodes, {
            x: (i) => {
              const seat = i % dealCount;
              const angle = (seat / dealCount) * Math.PI * 2 - Math.PI / 2;
              return Math.cos(angle) * distX;
            },
            y: (i) => {
              const seat = i % dealCount;
              const angle = (seat / dealCount) * Math.PI * 2 - Math.PI / 2;
              return Math.sin(angle) * distY;
            },
            scale: 0.58,
            opacity: 0,
            duration: 0.36,
            stagger: 0.025,
            ease: "power2.in",
          });
        }
      },
      [dealCount, onShuffleComplete, onShuffleStart, onStageChange, size]
    );

    useImperativeHandle(ref, () => ({
      triggerShuffle: () => runShuffle(false),
    }));

    useEffect(() => {
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (autoPlayOnMount && !prefersReduced) {
        const id = window.setTimeout(() => runShuffle(dealCount > 0), 80);
        return () => {
          window.clearTimeout(id);
          tlRef.current?.kill();
        };
      }
      if (autoPlayOnMount && prefersReduced) {
        const id = window.setTimeout(() => onShuffleComplete?.(), 50);
        return () => window.clearTimeout(id);
      }
      return () => {
        tlRef.current?.kill();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const { w, h } = DIMS[size];

    return (
      <div
        className={`relative select-none flex items-center justify-center ${interactive ? "cursor-pointer" : ""
          }`}
        style={{ width: w, height: h }}
        onClick={interactive && !isBusy ? () => runShuffle(false) : undefined}
        role={interactive ? "button" : undefined}
        aria-label={interactive ? "Click to shuffle deck" : "Shuffling card deck"}
        title={interactive ? "Click to shuffle" : undefined}
      >
        <div ref={stackRef} className="relative w-full h-full">
          {Array.from({ length: visibleCount }).map((_, idx) => {
            const isTop = idx === visibleCount - 1;
            return (
              <div
                key={idx}
                data-shuffle-card
                style={{
                  width: w,
                  height: h,
                  zIndex: idx,
                  transform: `translate3d(0, ${-idx * 0.3}px, 0)`,
                }}
                className={`absolute inset-0 bg-[#fdf7e7] border border-[#d8b970] p-[3px] rounded-none will-change-transform ${isTop
                  ? "shadow-[0_6px_18px_rgba(0,0,0,0.22)]"
                  : idx === 0
                    ? "shadow-[0_2px_4px_rgba(0,0,0,0.12)]"
                    : ""
                  }`}
              >
                <CardBackDesign compact={size === "sm"} />
              </div>
            );
          })}
        </div>
      </div>
    );
  }
);
