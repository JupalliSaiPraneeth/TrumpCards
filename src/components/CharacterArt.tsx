"use client";

import { memo, useState } from "react";
import Image from "next/image";
import {
  CHARACTER_IMAGE_FRAME_MAP,
  CHARACTER_IMAGE_MAP,
  optimizeCloudinaryUrl,
} from "@/data/characters";
import type { CharacterId } from "@/types/game";

interface CharacterArtProps {
  characterId: CharacterId;
  imageUrl?: string;
  className?: string;
  alt?: string;
}

const INK = "#14213d";

/** Shared eye helper for crisp cartoon charm. */
function Eyes({
  x1 = 44,
  x2 = 76,
  y = 54,
  rx = 8,
  ry = 10,
  pupilX = 0,
  pupilY = 1,
  color = "#14213d",
  sparkle = true,
  happy = false,
}: {
  x1?: number;
  x2?: number;
  y?: number;
  rx?: number;
  ry?: number;
  pupilX?: number;
  pupilY?: number;
  color?: string;
  sparkle?: boolean;
  happy?: boolean;
}) {
  if (happy) {
    return (
      <g fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round">
        <path d={`M ${x1 - 7} ${y + 2} Q ${x1} ${y - 8} ${x1 + 7} ${y + 2}`} />
        <path d={`M ${x2 - 7} ${y + 2} Q ${x2} ${y - 8} ${x2 + 7} ${y + 2}`} />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx={x1} cy={y} rx={rx} ry={ry} fill="#fff" stroke={INK} strokeWidth="2.8" />
      <ellipse cx={x2} cy={y} rx={rx} ry={ry} fill="#fff" stroke={INK} strokeWidth="2.8" />
      <circle cx={x1 + pupilX} cy={y + pupilY} r={Math.min(rx, ry) * 0.56} fill={color} />
      <circle cx={x2 + pupilX} cy={y + pupilY} r={Math.min(rx, ry) * 0.56} fill={color} />
      {sparkle && (
        <>
          <circle cx={x1 + pupilX - 1.8} cy={y + pupilY - 2.2} r="2.2" fill="#fff" />
          <circle cx={x2 + pupilX - 1.8} cy={y + pupilY - 2.2} r="2.2" fill="#fff" />
        </>
      )}
    </g>
  );
}

/** Shared comic sunburst backdrop inside portrait frame. */
function InnerBurst({ color = "rgba(255,255,255,0.3)" }: { color?: string }) {
  return (
    <g opacity="0.9">
      <polygon points="60,60 46,0 74,0" fill={color} />
      <polygon points="60,60 120,26 120,56" fill={color} />
      <polygon points="60,60 120,90 96,120" fill={color} />
      <polygon points="60,60 72,120 42,120" fill={color} />
      <polygon points="60,60 0,94 0,64" fill={color} />
      <polygon points="60,60 0,24 22,0" fill={color} />
    </g>
  );
}

/** Displays the character's official Cloudinary artwork when available, falling back to bespoke cel-shaded SVG. */
export const CharacterArt = memo(function CharacterArt({
  characterId,
  imageUrl,
  className = "w-full h-full",
  alt,
}: CharacterArtProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = optimizeCloudinaryUrl(imageUrl) ?? CHARACTER_IMAGE_MAP[characterId];
  const frame = CHARACTER_IMAGE_FRAME_MAP[characterId];
  const position = frame?.position ?? "50% 18%";
  const scale = frame?.scale ?? 1;
  const fit = frame?.fit ?? "cover";

  if (src && failedSrc !== src) {
    return (
      <div
        className={`relative w-full h-full overflow-hidden ${className}`}
        style={frame?.bg ? { backgroundColor: frame.bg } : undefined}
      >
        <Image
          key={src}
          src={src}
          alt={alt ?? `${characterId} illustration`}
          fill
          unoptimized
          loading="eager"
          decoding="sync"
          sizes="(max-width: 640px) 180px, 280px"
          className={fit === "contain" ? "object-contain" : "object-cover"}
          style={{
            objectPosition: position,
            transform: scale !== 1 ? `scale(${scale})` : undefined,
            transformOrigin: position,
          }}
          onError={() => setFailedSrc(src)}
        />
      </div>
    );
  }

  return (
    <svg
      key={characterId}
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label={alt ?? `${characterId} illustration`}
    >
      <InnerBurst />
      {renderPortrait(characterId)}
    </svg>
  );
});

function renderPortrait(id: CharacterId) {
  switch (id) {
    case "doraemon":
      return (
        <g>
          {/* Bamboo copter on head */}
          <ellipse cx="60" cy="11" rx="22" ry="4" fill="#ffd600" stroke={INK} strokeWidth="2.6" />
          <rect x="57" y="12" width="6" height="9" rx="2" fill="#ff9f1c" stroke={INK} strokeWidth="2.2" />
          <circle cx="60" cy="11" r="4" fill="#ff3b5c" stroke={INK} strokeWidth="2.2" />
          {/* Blue round body */}
          <path d="M26 120 Q28 92 60 92 Q92 92 94 120 Z" fill="#0099ff" stroke={INK} strokeWidth="3.2" />
          <ellipse cx="60" cy="112" rx="24" ry="18" fill="#ffffff" stroke={INK} strokeWidth="2.6" />
          <path d="M44 108 A16 14 0 0 0 76 108 Z" fill="#e0f2fe" stroke={INK} strokeWidth="2.5" />
          {/* Head */}
          <circle cx="60" cy="59" r="39" fill="#0099ff" stroke={INK} strokeWidth="3.5" />
          {/* White face mask */}
          <ellipse cx="60" cy="67" rx="32" ry="29" fill="#ffffff" stroke={INK} strokeWidth="2.8" />
          {/* Eyes */}
          <Eyes x1={50} x2={70} y={46} rx={10} ry={12} pupilY={2} />
          {/* Red nose & highlight */}
          <circle cx="60" cy="59" r="6.5" fill="#ff2e4c" stroke={INK} strokeWidth="2.6" />
          <circle cx="57.8" cy="56.8" r="2" fill="#ffffff" />
          {/* Whiskers & big happy smile */}
          <line x1="60" y1="65.5" x2="60" y2="83" stroke={INK} strokeWidth="2.6" />
          <path d="M37 73 Q60 96 83 73" fill="#ff4d6d" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M46 80 Q60 73 74 80 Q60 90 46 80 Z" fill="#ff9ebb" />
          <g stroke={INK} strokeWidth="2.4" strokeLinecap="round">
            <line x1="25" y1="60" x2="43" y2="64" />
            <line x1="23" y1="69" x2="42" y2="69" />
            <line x1="26" y1="78" x2="43" y2="74" />
            <line x1="95" y1="60" x2="77" y2="64" />
            <line x1="97" y1="69" x2="78" y2="69" />
            <line x1="94" y1="78" x2="77" y2="74" />
          </g>
          {/* Red collar & golden bell */}
          <rect x="33" y="90" width="54" height="9" rx="4.5" fill="#ff2e4c" stroke={INK} strokeWidth="2.8" />
          <circle cx="60" cy="99" r="9.5" fill="#ffd600" stroke={INK} strokeWidth="2.8" />
          <line x1="51.5" y1="97" x2="68.5" y2="97" stroke={INK} strokeWidth="2.2" />
          <circle cx="60" cy="101.5" r="2.6" fill={INK} />
          <line x1="60" y1="104" x2="60" y2="108" stroke={INK} strokeWidth="2.2" />
        </g>
      );

    case "dorami":
      return (
        <g>
          {/* Big red ribbon bow */}
          <path d="M60 22 L35 6 Q26 16 38 28 Z" fill="#ff2e4c" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M60 22 L85 6 Q94 16 82 28 Z" fill="#ff2e4c" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <circle cx="60" cy="20" r="6.5" fill="#ff5c74" stroke={INK} strokeWidth="2.6" />
          {/* Body */}
          <path d="M29 120 Q32 92 60 92 Q88 92 91 120 Z" fill="#ffd600" stroke={INK} strokeWidth="3.2" />
          <ellipse cx="60" cy="112" rx="22" ry="17" fill="#ffffff" stroke={INK} strokeWidth="2.5" />
          {/* Checkered pocket */}
          <path d="M46 108 A14 12 0 0 0 74 108 Z" fill="#fef08a" stroke={INK} strokeWidth="2.4" />
          {/* Yellow head */}
          <circle cx="60" cy="60" r="37" fill="#ffd600" stroke={INK} strokeWidth="3.5" />
          <ellipse cx="60" cy="68" rx="30" ry="27" fill="#ffffff" stroke={INK} strokeWidth="2.6" />
          {/* Eyes with lashes */}
          <Eyes x1={49} x2={71} y={48} rx={9} ry={11} pupilY={1.5} />
          <path d="M40 42 L35 38 M42 39 L39 34 M80 42 L85 38 M78 39 L81 34" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          {/* Rosy cheeks */}
          <ellipse cx="38" cy="68" rx="5.5" ry="3.5" fill="#ff8fab" opacity="0.7" />
          <ellipse cx="82" cy="68" rx="5.5" ry="3.5" fill="#ff8fab" opacity="0.7" />
          {/* Pink nose */}
          <circle cx="60" cy="60" r="5.5" fill="#ff5d8f" stroke={INK} strokeWidth="2.4" />
          <circle cx="58" cy="58.5" r="1.7" fill="#fff" />
          {/* Smile */}
          <path d="M42 74 Q60 91 78 74" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          {/* Whiskers */}
          <g stroke={INK} strokeWidth="2.1" strokeLinecap="round">
            <line x1="27" y1="62" x2="41" y2="65" />
            <line x1="26" y1="71" x2="40" y2="70" />
            <line x1="93" y1="62" x2="79" y2="65" />
            <line x1="94" y1="71" x2="80" y2="70" />
          </g>
          {/* Blue collar & tulip bell */}
          <rect x="35" y="90" width="50" height="8" rx="4" fill="#0099ff" stroke={INK} strokeWidth="2.6" />
          <circle cx="60" cy="99" r="8.5" fill="#ff2e4c" stroke={INK} strokeWidth="2.6" />
          <path d="M56 100 L60 94 L64 100 Z" fill="#ffd600" />
        </g>
      );

    case "nobita":
      return (
        <g>
          {/* Yellow polo shirt */}
          <path d="M22 120 Q28 94 60 94 Q92 94 98 120 Z" fill="#facc15" stroke={INK} strokeWidth="3.2" />
          <path d="M48 94 L60 105 L72 94" fill="#ffffff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          {/* Ears */}
          <circle cx="23" cy="63" r="8" fill="#ffe0bd" stroke={INK} strokeWidth="3" />
          <circle cx="97" cy="63" r="8" fill="#ffe0bd" stroke={INK} strokeWidth="3" />
          {/* Face */}
          <ellipse cx="60" cy="60" rx="34" ry="33" fill="#ffe0bd" stroke={INK} strokeWidth="3.2" />
          {/* Short dark hair */}
          <path d="M25 56 Q24 22 60 21 Q96 22 95 56 Q85 38 66 37 Q46 36 25 56 Z" fill="#1e293b" stroke={INK} strokeWidth="3" />
          {/* Iconic round glasses */}
          <circle cx="44" cy="59" r="13.5" fill="#e0f2fe" fillOpacity="0.65" stroke={INK} strokeWidth="3.2" />
          <circle cx="76" cy="59" r="13.5" fill="#e0f2fe" fillOpacity="0.65" stroke={INK} strokeWidth="3.2" />
          <line x1="57.5" y1="59" x2="62.5" y2="59" stroke={INK} strokeWidth="3" />
          <line x1="25" y1="58" x2="31" y2="58" stroke={INK} strokeWidth="2.6" />
          <line x1="89" y1="58" x2="95" y2="58" stroke={INK} strokeWidth="2.6" />
          {/* Eyes inside glasses */}
          <circle cx="44" cy="60" r="4" fill={INK} />
          <circle cx="76" cy="60" r="4" fill={INK} />
          <circle cx="42.5" cy="58.5" r="1.4" fill="#fff" />
          <circle cx="74.5" cy="58.5" r="1.4" fill="#fff" />
          {/* Rosy cheeks & surprised/cheerful grin */}
          <ellipse cx="34" cy="76" rx="5" ry="3" fill="#fb7185" opacity="0.55" />
          <ellipse cx="86" cy="76" rx="5" ry="3" fill="#fb7185" opacity="0.55" />
          <path d="M51 77 Q60 88 69 77 Z" fill="#fb7185" stroke={INK} strokeWidth="2.5" />
          {/* Zero-mark paper badge corner */}
          <g transform="translate(88, 12) rotate(14)">
            <rect width="20" height="24" rx="2" fill="#fff" stroke={INK} strokeWidth="2.2" />
            <text x="10" y="16" textAnchor="middle" fontSize="11" fontWeight="900" fill="#ef4444">0</text>
          </g>
        </g>
      );

    case "shizuka":
      return (
        <g>
          {/* Cute pigtails */}
          <ellipse cx="19" cy="56" rx="11" ry="18" transform="rotate(14 19 56)" fill="#27272a" stroke={INK} strokeWidth="3" />
          <ellipse cx="101" cy="56" rx="11" ry="18" transform="rotate(-14 101 56)" fill="#27272a" stroke={INK} strokeWidth="3" />
          <circle cx="26" cy="43" r="5" fill="#f472b6" stroke={INK} strokeWidth="2.2" />
          <circle cx="94" cy="43" r="5" fill="#f472b6" stroke={INK} strokeWidth="2.2" />
          {/* Pink dress */}
          <path d="M25 120 Q30 92 60 92 Q90 92 95 120 Z" fill="#f472b6" stroke={INK} strokeWidth="3.2" />
          <path d="M47 93 Q60 107 73 93" fill="#fff" stroke={INK} strokeWidth="2.6" />
          <circle cx="60" cy="106" r="3.5" fill="#ffd600" stroke={INK} strokeWidth="1.8" />
          {/* Face */}
          <ellipse cx="60" cy="60" rx="32" ry="32" fill="#ffe5d0" stroke={INK} strokeWidth="3.2" />
          {/* Neat bangs */}
          <path d="M26 55 Q27 20 60 20 Q93 20 94 55 Q80 42 68 44 Q60 36 52 44 Q39 42 26 55 Z" fill="#27272a" stroke={INK} strokeWidth="3" />
          <Eyes x1={46} x2={74} y={59} rx={7.5} ry={9.5} color="#3b2f2f" />
          <ellipse cx="36" cy="70" rx="5.5" ry="3" fill="#fb7185" opacity="0.55" />
          <ellipse cx="84" cy="70" rx="5.5" ry="3" fill="#fb7185" opacity="0.55" />
          <path d="M52 76 Q60 84 68 76" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          {/* Sparkle star */}
          <path d="M98 18 L101 25 L108 26 L102 31 L104 38 L98 34 L92 38 L94 31 L88 26 L95 25 Z" fill="#ffd600" stroke={INK} strokeWidth="2" />
        </g>
      );

    case "gian":
      return (
        <g>
          {/* Orange shirt with bold zigzag stripe */}
          <path d="M12 120 Q18 90 60 90 Q102 90 108 120 Z" fill="#f97316" stroke={INK} strokeWidth="3.4" />
          <path d="M24 109 L42 103 L54 112 L68 102 L82 111 L96 105" fill="none" stroke="#ffd600" strokeWidth="5.5" strokeLinejoin="round" />
          {/* Big jaw face */}
          <path d="M22 50 Q22 22 60 22 Q98 22 98 50 L96 74 Q94 94 60 94 Q26 94 24 74 Z" fill="#f6c79c" stroke={INK} strokeWidth="3.5" />
          {/* Spiky buzzcut hair */}
          <path d="M22 52 Q20 18 60 18 Q100 18 98 52 Q86 35 72 38 Q60 27 48 38 Q33 35 22 52 Z" fill="#1e293b" stroke={INK} strokeWidth="3" />
          {/* Fierce thick eyebrows */}
          <path d="M32 47 L52 52" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <path d="M88 47 L68 52" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <Eyes x1={44} x2={76} y={60} rx={7} ry={8} pupilY={0.5} />
          {/* Broad nose */}
          <path d="M55 69 Q60 64 65 69" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          {/* Huge shouting singer mouth */}
          <path d="M38 75 Q60 94 82 75 Q60 71 38 75 Z" fill="#e11d48" stroke={INK} strokeWidth="3" />
          <rect x="46" y="75" width="28" height="5" rx="1.5" fill="#fff" />
          {/* Golden mic prop */}
          <g transform="translate(88, 72) rotate(22)">
            <rect x="6" y="14" width="7" height="22" rx="3" fill="#334155" stroke={INK} strokeWidth="2.2" />
            <circle cx="9.5" cy="10" r="8" fill="#ffd600" stroke={INK} strokeWidth="2.4" />
          </g>
        </g>
      );

    case "suneo":
      return (
        <g>
          {/* Stylish teal jacket */}
          <path d="M24 120 Q30 94 60 94 Q90 94 96 120 Z" fill="#06b6d4" stroke={INK} strokeWidth="3.2" />
          <polygon points="50,94 60,115 70,94" fill="#fff" stroke={INK} strokeWidth="2.4" />
          {/* Pointed classic Suneo hairstyle */}
          <path d="M24 62 Q18 22 44 26 L62 12 L74 28 Q104 18 108 42 Q90 48 80 42 Q60 32 24 62 Z" fill="#1e293b" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          {/* Fox-like face with pointed chin */}
          <path d="M28 54 Q28 32 60 34 Q90 36 86 64 Q80 86 58 92 Q34 86 28 54 Z" fill="#ffe0bd" stroke={INK} strokeWidth="3.2" />
          {/* Pointy nose extending right */}
          <path d="M68 62 Q94 64 88 70 Q76 74 66 71" fill="#ffe0bd" stroke={INK} strokeWidth="2.8" />
          <Eyes x1={43} x2={64} y={56} rx={7} ry={8.5} pupilX={2} />
          {/* Smug eyebrows */}
          <path d="M34 44 Q43 40 52 45" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M56 45 Q65 38 74 44" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          {/* Smug grin */}
          <path d="M40 76 Q55 83 72 74" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          {/* Sparkle glint */}
          <path d="M18 22 L21 29 L28 30 L22 35 L24 42 L18 38 L12 42 L14 35 L8 30 L15 29 Z" fill="#38bdf8" stroke={INK} strokeWidth="2" />
        </g>
      );

    case "dekisugi":
      return (
        <g>
          {/* Crisp academy sweater */}
          <path d="M22 120 Q28 93 60 93 Q92 93 98 120 Z" fill="#4f46e5" stroke={INK} strokeWidth="3.2" />
          <polygon points="48,93 60,109 72,93" fill="#ffffff" stroke={INK} strokeWidth="2.5" />
          {/* Face */}
          <ellipse cx="60" cy="60" rx="33" ry="33" fill="#ffe5d0" stroke={INK} strokeWidth="3.2" />
          {/* Handsome swept hair */}
          <path d="M25 56 Q22 20 60 18 Q98 20 95 56 Q80 34 62 40 Q46 30 25 56 Z" fill="#1e1b4b" stroke={INK} strokeWidth="3" />
          {/* Confident bright eyes */}
          <Eyes x1={45} x2={75} y={58} rx={8} ry={9.5} color="#312e81" />
          <path d="M35 45 L53 45 M67 45 L85 45" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M48 76 Q60 85 72 76" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          {/* 100-score badge */}
          <g transform="translate(82, 10) rotate(12)">
            <circle cx="15" cy="15" r="14" fill="#ffd600" stroke={INK} strokeWidth="2.4" />
            <text x="15" y="19" textAnchor="middle" fontSize="9.5" fontWeight="900" fill={INK}>100</text>
          </g>
        </g>
      );

    case "mini-dora":
      return (
        <g>
          {/* Mini copter */}
          <ellipse cx="60" cy="24" rx="18" ry="3.5" fill="#ffd600" stroke={INK} strokeWidth="2.4" />
          <rect x="57.5" y="25" width="5" height="7" rx="2" fill="#fb923c" stroke={INK} strokeWidth="2" />
          {/* Tiny round red body */}
          <circle cx="60" cy="96" r="22" fill="#ef4444" stroke={INK} strokeWidth="3.2" />
          <ellipse cx="60" cy="99" rx="14" ry="12" fill="#fff" stroke={INK} strokeWidth="2.4" />
          {/* Oversized adorable red head */}
          <circle cx="60" cy="61" r="32" fill="#ef4444" stroke={INK} strokeWidth="3.4" />
          <ellipse cx="60" cy="68" rx="26" ry="23" fill="#ffffff" stroke={INK} strokeWidth="2.6" />
          <Eyes x1={50} x2={70} y={52} rx={8.5} ry={10} pupilY={1.5} />
          <circle cx="60" cy="63" r="5" fill="#ffd600" stroke={INK} strokeWidth="2.3" />
          <path d="M44 74 Q60 88 76 74" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <g stroke={INK} strokeWidth="2" strokeLinecap="round">
            <line x1="32" y1="64" x2="45" y2="66" />
            <line x1="31" y1="71" x2="44" y2="71" />
            <line x1="88" y1="64" x2="75" y2="66" />
            <line x1="89" y1="71" x2="76" y2="71" />
          </g>
          <rect x="39" y="88" width="42" height="7" rx="3.5" fill="#38bdf8" stroke={INK} strokeWidth="2.4" />
          <circle cx="60" cy="95" r="7" fill="#ffd600" stroke={INK} strokeWidth="2.4" />
        </g>
      );

    case "sewashi":
      return (
        <g>
          <path d="M24 120 Q30 93 60 93 Q90 93 96 120 Z" fill="#14b8a6" stroke={INK} strokeWidth="3.2" />
          <path d="M46 93 L60 107 L74 93" fill="#ffd600" stroke={INK} strokeWidth="2.5" />
          <ellipse cx="60" cy="60" rx="33" ry="32" fill="#ffe5d0" stroke={INK} strokeWidth="3.2" />
          {/* Future goggles cap */}
          <path d="M26 52 Q26 18 60 18 Q94 18 94 52 Z" fill="#0f766e" stroke={INK} strokeWidth="3" />
          <circle cx="46" cy="36" r="9" fill="#bae6fd" stroke={INK} strokeWidth="2.8" />
          <circle cx="74" cy="36" r="9" fill="#bae6fd" stroke={INK} strokeWidth="2.8" />
          <line x1="55" y1="36" x2="65" y2="36" stroke={INK} strokeWidth="2.8" />
          <Eyes x1={46} x2={74} y={62} rx={7} ry={8.5} />
          <path d="M49 77 Q60 88 71 77 Z" fill="#ff5c74" stroke={INK} strokeWidth="2.5" />
        </g>
      );

    case "jaiko":
      return (
        <g>
          <path d="M18 120 Q24 91 60 91 Q96 91 102 120 Z" fill="#e879f9" stroke={INK} strokeWidth="3.2" />
          <circle cx="60" cy="62" r="34" fill="#f9d2b4" stroke={INK} strokeWidth="3.2" />
          {/* Classic beret */}
          <ellipse cx="60" cy="31" rx="36" ry="13" fill="#a21caf" stroke={INK} strokeWidth="3.2" />
          <rect x="57" y="13" width="6" height="8" rx="3" fill="#a21caf" stroke={INK} strokeWidth="2.4" />
          <path d="M26 52 Q40 40 60 40 Q80 40 94 52 Q88 38 60 36 Q32 38 26 52 Z" fill="#3f2e21" stroke={INK} strokeWidth="2.4" />
          <Eyes x1={46} x2={74} y={61} rx={7} ry={8} />
          <ellipse cx="34" cy="72" rx="6" ry="3.5" fill="#fb7185" opacity="0.6" />
          <ellipse cx="86" cy="72" rx="6" ry="3.5" fill="#fb7185" opacity="0.6" />
          <path d="M48 77 Q60 86 72 77" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          {/* Manga dip pen */}
          <g transform="translate(88, 66) rotate(28)">
            <rect x="3" y="12" width="6" height="24" rx="2" fill="#ffd600" stroke={INK} strokeWidth="2.2" />
            <polygon points="1,12 11,12 6,0" fill="#e2e8f0" stroke={INK} strokeWidth="2.2" />
          </g>
        </g>
      );

    case "tamako":
      return (
        <g>
          <path d="M20 120 Q28 91 60 91 Q92 91 100 120 Z" fill="#f43f5e" stroke={INK} strokeWidth="3.2" />
          <path d="M46 92 L60 107 L74 92" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <ellipse cx="60" cy="60" rx="32" ry="34" fill="#ffe0bd" stroke={INK} strokeWidth="3.2" />
          {/* Rolled mom hair */}
          <path d="M22 60 Q20 16 60 18 Q100 16 98 60 Q88 38 60 36 Q32 38 22 60 Z" fill="#292524" stroke={INK} strokeWidth="3" />
          <circle cx="24" cy="54" r="9" fill="#292524" stroke={INK} strokeWidth="2.8" />
          <circle cx="96" cy="54" r="9" fill="#292524" stroke={INK} strokeWidth="2.8" />
          {/* Sharp glasses */}
          <rect x="32" y="50" width="23" height="16" rx="4" fill="#fff" fillOpacity="0.55" stroke={INK} strokeWidth="2.8" />
          <rect x="65" y="50" width="23" height="16" rx="4" fill="#fff" fillOpacity="0.55" stroke={INK} strokeWidth="2.8" />
          <line x1="55" y1="57" x2="65" y2="57" stroke={INK} strokeWidth="2.8" />
          <circle cx="43.5" cy="58" r="3.5" fill={INK} />
          <circle cx="76.5" cy="58" r="3.5" fill={INK} />
          <path d="M35 45 L53 47 M85 45 L67 47" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M48 77 Q60 83 72 77" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case "nobisuke":
      return (
        <g>
          {/* Business suit & tie */}
          <path d="M18 120 Q26 91 60 91 Q94 91 102 120 Z" fill="#1e3a8a" stroke={INK} strokeWidth="3.2" />
          <polygon points="48,91 60,115 72,91" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <polygon points="56,95 64,95 62,118 58,118" fill="#ef4444" stroke={INK} strokeWidth="2" />
          <ellipse cx="60" cy="60" rx="34" ry="33" fill="#f7cfa8" stroke={INK} strokeWidth="3.2" />
          {/* Neat parted hair */}
          <path d="M25 56 Q24 19 60 19 Q96 19 95 56 Q78 33 56 38 Q42 32 25 56 Z" fill="#1e293b" stroke={INK} strokeWidth="3" />
          {/* Gentle smiling eyes */}
          <Eyes x1={44} x2={76} y={59} happy />
          <path d="M46 77 Q60 86 74 77" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M55 69 Q60 72 65 69" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case "sensei":
      return (
        <g>
          <path d="M18 120 Q26 92 60 92 Q94 92 102 120 Z" fill="#475569" stroke={INK} strokeWidth="3.2" />
          <polygon points="49,92 60,114 71,92" fill="#f8fafc" stroke={INK} strokeWidth="2.4" />
          <polygon points="57,96 63,96 62,118 58,118" fill="#f59e0b" stroke={INK} strokeWidth="2" />
          <ellipse cx="60" cy="59" rx="33" ry="34" fill="#f5cba7" stroke={INK} strokeWidth="3.2" />
          <path d="M26 50 Q26 18 60 19 Q94 18 94 50 Q80 35 60 36 Q40 35 26 50 Z" fill="#334155" stroke={INK} strokeWidth="3" />
          <circle cx="44" cy="58" r="11" fill="#e0f2fe" fillOpacity="0.6" stroke={INK} strokeWidth="2.8" />
          <circle cx="76" cy="58" r="11" fill="#e0f2fe" fillOpacity="0.6" stroke={INK} strokeWidth="2.8" />
          <line x1="55" y1="58" x2="65" y2="58" stroke={INK} strokeWidth="2.6" />
          <circle cx="44" cy="59" r="3.4" fill={INK} />
          <circle cx="76" cy="59" r="3.4" fill={INK} />
          <path d="M35 44 L52 47 M85 44 L68 47" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M47 79 Q60 72 73 79" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          {/* Chalk stick */}
          <rect x="92" y="18" width="9" height="26" rx="3" transform="rotate(20 96 31)" fill="#fff" stroke={INK} strokeWidth="2.4" />
        </g>
      );

    case "gian-mom":
      return (
        <g>
          {/* Apron over crimson blouse */}
          <path d="M12 120 Q20 88 60 88 Q100 88 108 120 Z" fill="#dc2626" stroke={INK} strokeWidth="3.4" />
          <path d="M34 94 L86 94 L90 120 L30 120 Z" fill="#fef08a" stroke={INK} strokeWidth="2.8" />
          {/* Mighty head */}
          <ellipse cx="60" cy="58" rx="36" ry="34" fill="#f3c19d" stroke={INK} strokeWidth="3.5" />
          {/* Classic bun + headband */}
          <circle cx="60" cy="18" r="13" fill="#292524" stroke={INK} strokeWidth="3" />
          <path d="M23 52 Q24 22 60 22 Q96 22 97 52 Q84 36 60 36 Q36 36 23 52 Z" fill="#292524" stroke={INK} strokeWidth="3" />
          {/* Blazing comic anger mark! */}
          <path d="M84 26 L90 32 M90 26 L84 32 M87 22 L95 29" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 45 L53 52 M88 45 L67 52" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
          <Eyes x1={44} x2={76} y={60} rx={7} ry={8} />
          <path d="M40 75 Q60 93 80 75 Q60 72 40 75 Z" fill="#b91c1c" stroke={INK} strokeWidth="2.8" />
          <rect x="48" y="75" width="24" height="5" rx="1" fill="#fff" />
        </g>
      );

    case "kaminari":
      return (
        <g>
          {/* Traditional kimono jacket */}
          <path d="M16 120 Q24 91 60 91 Q96 91 104 120 Z" fill="#57534e" stroke={INK} strokeWidth="3.2" />
          <path d="M44 92 L60 116 L76 92" fill="#e7e5e4" stroke={INK} strokeWidth="2.8" />
          <ellipse cx="60" cy="58" rx="34" ry="34" fill="#f3c8a4" stroke={INK} strokeWidth="3.2" />
          {/* Classic bald top + fluffy grey side tufts */}
          <circle cx="25" cy="54" r="11" fill="#d6d3d1" stroke={INK} strokeWidth="2.8" />
          <circle cx="95" cy="54" r="11" fill="#d6d3d1" stroke={INK} strokeWidth="2.8" />
          {/* Bushy white eyebrows */}
          <path d="M32 46 Q43 40 54 49" fill="none" stroke="#f5f5f4" strokeWidth="6" strokeLinecap="round" />
          <path d="M32 46 Q43 40 54 49" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M88 46 Q77 40 66 49" fill="none" stroke="#f5f5f4" strokeWidth="6" strokeLinecap="round" />
          <path d="M88 46 Q77 40 66 49" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <Eyes x1={45} x2={75} y={59} rx={6.5} ry={7.5} />
          {/* Grand white mustache */}
          <path d="M36 78 Q48 69 60 75 Q72 69 84 78 Q72 86 60 80 Q48 86 36 78 Z" fill="#f5f5f4" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          {/* Lightning bolt badge */}
          <polygon points="94,10 86,26 95,26 90,40 105,21 96,21" fill="#ffd600" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        </g>
      );

    case "mii-chan":
      return (
        <g>
          {/* Cat ears */}
          <polygon points="30,48 26,18 52,32" fill="#f9a8d4" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="90,48 94,18 68,32" fill="#f9a8d4" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="33,42 31,26 46,34" fill="#fff" />
          <polygon points="87,42 89,26 74,34" fill="#fff" />
          {/* Cute body & fluffy tail */}
          <path d="M84 106 Q112 96 102 74" fill="none" stroke="#fbcfe8" strokeWidth="10" strokeLinecap="round" />
          <path d="M84 106 Q112 96 102 74" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M30 120 Q34 90 60 90 Q86 90 90 120 Z" fill="#fbcfe8" stroke={INK} strokeWidth="3.2" />
          <ellipse cx="60" cy="62" rx="34" ry="29" fill="#fdf2f8" stroke={INK} strokeWidth="3.2" />
          {/* Cute forehead stripes */}
          <path d="M52 34 L54 45 M60 33 L60 44 M68 34 L66 45" stroke="#f472b6" strokeWidth="4" strokeLinecap="round" />
          <Eyes x1={46} x2={74} y={60} rx={8} ry={9.5} color="#831843" />
          <ellipse cx="60" cy="68" rx="4.5" ry="3.2" fill="#f472b6" stroke={INK} strokeWidth="2" />
          <path d="M51 74 Q56 80 60 73 Q64 80 69 74" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <rect x="38" y="88" width="44" height="7" rx="3.5" fill="#ec4899" stroke={INK} strokeWidth="2.4" />
          <circle cx="60" cy="95" r="7" fill="#ffd600" stroke={INK} strokeWidth="2.4" />
        </g>
      );

    case "piisuke":
      return (
        <g>
          {/* Ocean wave crest at base */}
          <path d="M0 105 Q30 92 60 104 T120 102 L120 120 L0 120 Z" fill="#38bdf8" stroke={INK} strokeWidth="2.8" />
          {/* Long friendly dinosaur neck */}
          <path d="M40 112 Q36 74 52 52 L72 56 Q62 84 68 112 Z" fill="#34d399" stroke={INK} strokeWidth="3.2" />
          {/* Cute rounded head */}
          <ellipse cx="66" cy="48" rx="31" ry="23" fill="#34d399" stroke={INK} strokeWidth="3.4" />
          {/* Soft cream underbelly */}
          <path d="M45 64 Q58 58 76 62" fill="none" stroke="#a7f3d0" strokeWidth="6" strokeLinecap="round" />
          <Eyes x1={55} x2={79} y={44} rx={8} ry={9.5} color="#064e3b" />
          <ellipse cx="44" cy="54" rx="5" ry="3" fill="#fb7185" opacity="0.55" />
          <path d="M56 58 Q70 67 86 55" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          {/* Water droplets */}
          <circle cx="24" cy="36" r="5" fill="#e0f2fe" stroke={INK} strokeWidth="2.2" />
          <circle cx="100" cy="28" r="6" fill="#e0f2fe" stroke={INK} strokeWidth="2.2" />
        </g>
      );

    case "grandma":
      return (
        <g>
          <path d="M20 120 Q28 92 60 92 Q92 92 100 120 Z" fill="#a855f7" stroke={INK} strokeWidth="3.2" />
          <path d="M44 92 L60 112 L76 92" fill="#f3e8ff" stroke={INK} strokeWidth="2.6" />
          <ellipse cx="60" cy="60" rx="33" ry="32" fill="#fce4cc" stroke={INK} strokeWidth="3.2" />
          {/* Soft silver hair bun */}
          <circle cx="60" cy="20" r="12" fill="#e2e8f0" stroke={INK} strokeWidth="2.8" />
          <path d="M25 56 Q26 23 60 23 Q94 23 95 56 Q80 39 60 39 Q40 39 25 56 Z" fill="#e2e8f0" stroke={INK} strokeWidth="3" />
          <Eyes x1={44} x2={76} y={59} happy />
          <ellipse cx="35" cy="70" rx="6" ry="3.5" fill="#fb7185" opacity="0.5" />
          <ellipse cx="85" cy="70" rx="6" ry="3.5" fill="#fb7185" opacity="0.5" />
          <path d="M49 77 Q60 85 71 77" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          {/* Warm sparkle heart */}
          <path d="M96 28 C96 22 87 22 87 29 C87 34 96 40 96 40 C96 40 105 34 105 29 C105 22 96 22 96 28 Z" fill="#f472b6" stroke={INK} strokeWidth="2.2" />
        </g>
      );

    case "sunekichi":
      return (
        <g>
          <path d="M18 120 Q26 91 60 91 Q94 91 102 120 Z" fill="#0d9488" stroke={INK} strokeWidth="3.2" />
          <polygon points="48,91 60,110 72,91" fill="#f0fdfa" stroke={INK} strokeWidth="2.5" />
          <ellipse cx="60" cy="60" rx="32" ry="33" fill="#ffe0bd" stroke={INK} strokeWidth="3.2" />
          {/* Cool racing visor hair */}
          <path d="M24 54 Q20 18 62 18 Q104 16 98 46 Q84 36 60 36 Q38 36 24 54 Z" fill="#0f172a" stroke={INK} strokeWidth="3" />
          {/* Stylish tinted sunglasses */}
          <polygon points="30,51 56,51 54,67 34,67" fill="#0284c7" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="64,51 90,51 86,67 66,67" fill="#0284c7" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <line x1="56" y1="56" x2="64" y2="56" stroke={INK} strokeWidth="3" />
          <line x1="36" y1="55" x2="43" y2="62" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="70" y1="55" x2="77" y2="62" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M47 77 Q60 85 73 75" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case "sumire":
      return (
        <g>
          {/* Flowing idol hair */}
          <path d="M18 110 Q14 36 60 22 Q106 36 102 110 Z" fill="#7c2d12" stroke={INK} strokeWidth="3.2" />
          <path d="M24 120 Q30 92 60 92 Q90 92 96 120 Z" fill="#fb7185" stroke={INK} strokeWidth="3.2" />
          <ellipse cx="60" cy="60" rx="31" ry="32" fill="#ffe8d6" stroke={INK} strokeWidth="3.2" />
          <path d="M27 54 Q30 22 60 22 Q90 22 93 54 Q76 38 60 44 Q44 38 27 54 Z" fill="#7c2d12" stroke={INK} strokeWidth="2.8" />
          <Eyes x1={46} x2={74} y={59} rx={8} ry={9.5} color="#9f1239" />
          <ellipse cx="36" cy="70" rx="5.5" ry="3" fill="#fb7185" opacity="0.6" />
          <ellipse cx="84" cy="70" rx="5.5" ry="3" fill="#fb7185" opacity="0.6" />
          <path d="M50 76 Q60 86 70 76" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          {/* Star hair clip */}
          <path d="M36 28 L39 35 L46 36 L41 41 L42 48 L36 44 L30 48 L31 41 L26 36 L33 35 Z" fill="#ffd600" stroke={INK} strokeWidth="2.2" />
        </g>
      );

    case "peko":
      return (
        <g>
          {/* Explorer red cape */}
          <path d="M18 120 Q28 88 60 88 Q92 88 102 120 Z" fill="#dc2626" stroke={INK} strokeWidth="3.2" />
          <circle cx="60" cy="95" r="7" fill="#ffd600" stroke={INK} strokeWidth="2.4" />
          {/* Floppy puppy ears */}
          <ellipse cx="26" cy="66" rx="12" ry="22" transform="rotate(14 26 66)" fill="#b45309" stroke={INK} strokeWidth="3" />
          <ellipse cx="94" cy="66" rx="12" ry="22" transform="rotate(-14 94 66)" fill="#b45309" stroke={INK} strokeWidth="3" />
          {/* White noble pup head */}
          <circle cx="60" cy="60" r="32" fill="#fffbeb" stroke={INK} strokeWidth="3.2" />
          {/* Tiny golden prince crown */}
          <polygon points="44,31 46,15 54,25 60,12 66,25 74,15 76,31" fill="#ffd600" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <Eyes x1={46} x2={74} y={58} rx={7.5} ry={9} color="#451a03" />
          <ellipse cx="60" cy="69" rx="6" ry="4.5" fill={INK} />
          <path d="M51 78 Q60 86 69 78" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    case "riruru":
      return (
        <g>
          {/* Energy wings behind shoulders */}
          <path d="M10 86 L40 94 L22 60 Z" fill="#38bdf8" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M110 86 L80 94 L98 60 Z" fill="#38bdf8" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          {/* Sleek futuristic armor */}
          <path d="M26 120 Q30 92 60 92 Q90 92 94 120 Z" fill="#4f46e5" stroke={INK} strokeWidth="3.2" />
          <circle cx="60" cy="105" r="7" fill="#38bdf8" stroke={INK} strokeWidth="2.4" />
          {/* Flowing golden-blue hair */}
          <path d="M22 104 Q20 26 60 20 Q100 26 98 104 Z" fill="#6366f1" stroke={INK} strokeWidth="3" />
          <ellipse cx="60" cy="60" rx="31" ry="31" fill="#fff0e5" stroke={INK} strokeWidth="3.2" />
          {/* Winged headband */}
          <path d="M28 46 Q60 32 92 46" fill="none" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
          <path d="M28 46 Q60 32 92 46" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <Eyes x1={46} x2={74} y={59} rx={8} ry={9.5} color="#312e81" />
          <path d="M51 76 Q60 83 69 76" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    case "kibo":
      return (
        <g>
          {/* Sprouting leaf crown */}
          <path d="M60 34 Q42 8 28 24 Q42 36 60 34 Z" fill="#4ade80" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M60 34 Q78 8 92 24 Q78 36 60 34 Z" fill="#22c55e" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          {/* Round green body */}
          <path d="M30 120 Q32 88 60 88 Q88 88 90 120 Z" fill="#16a34a" stroke={INK} strokeWidth="3.2" />
          {/* Seed spirit head */}
          <ellipse cx="60" cy="66" rx="33" ry="30" fill="#86efac" stroke={INK} strokeWidth="3.4" />
          <Eyes x1={46} x2={74} y={64} rx={8.5} ry={10} color="#14532d" />
          <ellipse cx="36" cy="75" rx="5.5" ry="3" fill="#fde047" opacity="0.8" />
          <ellipse cx="84" cy="75" rx="5.5" ry="3" fill="#fde047" opacity="0.8" />
          <path d="M51 80 Q60 88 69 80" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case "muku":
    default:
      return (
        <g>
          {/* Sturdy pup body */}
          <path d="M24 120 Q30 90 60 90 Q90 90 96 120 Z" fill="#d97706" stroke={INK} strokeWidth="3.2" />
          <rect x="36" y="90" width="48" height="9" rx="4.5" fill="#ef4444" stroke={INK} strokeWidth="2.6" />
          <circle cx="60" cy="100" r="6" fill="#ffd600" stroke={INK} strokeWidth="2.4" />
          {/* Perky dog ears */}
          <polygon points="30,52 24,20 52,36" fill="#92400e" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="90,52 96,20 68,36" fill="#92400e" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
          {/* Round brown dog face */}
          <ellipse cx="60" cy="62" rx="34" ry="30" fill="#f59e0b" stroke={INK} strokeWidth="3.4" />
          <ellipse cx="60" cy="72" rx="20" ry="15" fill="#fef3c7" stroke={INK} strokeWidth="2.6" />
          <Eyes x1={45} x2={75} y={54} rx={7} ry={8.5} color="#451a03" />
          <ellipse cx="60" cy="66" rx="7" ry="5" fill={INK} />
          <path d="M48 76 Q60 86 72 76" fill="#ef4444" stroke={INK} strokeWidth="2.4" />
        </g>
      );
  }
}
