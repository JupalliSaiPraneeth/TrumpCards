"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Volume2, VolumeX, X } from "lucide-react";
import type { WinVideoSources } from "@/data/winVideos";

interface WinVideoOverlayProps {
  open: boolean;
  sources: WinVideoSources | null;
  winnerName: string;
  cardName: string;
  appMuted: boolean;
  onClose: () => void;
}

/**
 * Full-screen mobile round-win video overlay (edge-to-edge 100dvw × 100dvh).
 * Autoplays immediately on reveal, falls back to muted if browser blocks audio,
 * and auto-closes on end, error, Escape, or Skip.
 */
export function WinVideoOverlay({
  open,
  sources,
  winnerName,
  cardName,
  appMuted,
  onClose,
}: WinVideoOverlayProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onCloseRef = useRef(onClose);
  const [isVideoMuted, setIsVideoMuted] = useState(appMuted);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const videoSrcKey = sources?.mp4Url ?? null;

  // Attempt autoplay immediately when opened; gracefully fall back to muted if blocked
  useEffect(() => {
    if (!open || !videoSrcKey) return;
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    video.currentTime = 0;
    video.muted = appMuted;

    const tryPlay = async () => {
      try {
        await video.play();
        if (!cancelled) setIsVideoMuted(video.muted);
      } catch {
        // Autoplay with audio was blocked — retry muted so clip still plays immediately
        if (cancelled) return;
        video.muted = true;
        setIsVideoMuted(true);
        try {
          await video.play();
        } catch {
          // If even muted playback fails, don't trap the user
          if (!cancelled) onCloseRef.current();
        }
      }
    };

    void tryPlay();

    return () => {
      cancelled = true;
      video.pause();
    };
  }, [open, videoSrcKey, appMuted]);

  // Allow Escape to skip immediately
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsVideoMuted(nextMuted);
    if (video.paused) {
      void video.play().catch(() => {});
    }
  };

  if (typeof document === "undefined") return null;

  // Render via portal onto document.body so the video escapes #landscape-app-root's
  // 90deg CSS rotation and always plays upright in true full-screen portrait on mobile.
  return createPortal(
    <AnimatePresence>
      {open && sources && (
        <motion.div
          key="win-video-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[200] w-dvw h-dvh bg-black overflow-hidden"
        >
          {/* Edge-to-edge full-screen portrait video */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            preload="auto"
            muted={appMuted}
            onEnded={onClose}
            onError={onClose}
            className="w-full h-full object-cover object-center bg-black block"
          >
            <source src={sources.mp4Url} type="video/mp4" />
            <source src={sources.movUrl} type="video/quicktime" />
            <source src={sources.movUrl} />
          </video>

          {/* Floating top-right controls */}
          <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
            <button
              type="button"
              onClick={toggleSound}
              className="px-3 py-2 bg-black/55 hover:bg-black/75 backdrop-blur-sm border border-[#d4af5e]/70 text-[#f4e7c3] text-[11px] font-bold uppercase tracking-wider rounded-none flex items-center gap-1.5 cursor-pointer transition-colors"
              aria-label={isVideoMuted ? "Unmute video" : "Mute video"}
            >
              {isVideoMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Sound</span>
                </>
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#f0cf7b]" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 bg-black/55 hover:bg-black/75 backdrop-blur-sm border border-[#d4af5e]/70 text-[#f4e7c3] text-[11px] font-extrabold uppercase tracking-wider rounded-none flex items-center gap-1 cursor-pointer transition-colors"
              aria-label="Skip video"
            >
              <span>Skip</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Subtle floating bottom gradient caption */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 px-4 pt-12 pb-6 bg-gradient-to-t from-black/80 via-black/35 to-transparent flex items-end justify-between gap-3">
            <p
              style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
              className="text-sm font-bold text-[#f4e7c3] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] truncate"
            >
              {winnerName} wins with {cardName}
            </p>
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-[0.18em] text-[#f0cf7b]">
              Round Win
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
