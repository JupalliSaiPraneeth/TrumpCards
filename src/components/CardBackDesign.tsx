"use client";

import Image from "next/image";

interface CardBackDesignProps {
  compact?: boolean;
}

/**
 * Displays /backsidecard.jpeg from the public folder with sharp edges (rounded-none).
 */
export function CardBackDesign({ compact = false }: CardBackDesignProps) {
  return (
    <div className="relative w-full h-full rounded-none overflow-hidden bg-[#0c1e4a]">
      <Image
        src="/backsidecard.jpeg"
        alt="Doraemon card back"
        fill
        sizes={compact ? "120px" : "300px"}
        loading={compact ? "lazy" : "eager"}
        className="object-cover object-center select-none pointer-events-none"
        draggable={false}
      />
    </div>
  );
}

