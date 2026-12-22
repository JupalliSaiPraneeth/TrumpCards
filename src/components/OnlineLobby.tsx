"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Check, Copy, Crown, LogOut, Play, Users } from "lucide-react";
import { getAvatarPreset } from "@/data/avatars";
import { useSiteTheme } from "@/hooks/useSiteTheme";
import type { RoomSession, RoomSnapshot } from "@/types/room";

interface OnlineLobbyProps {
  session: RoomSession | null;
  snapshot: RoomSnapshot | null;
  error: string | null;
  configWarning?: string | null;
  loading: boolean;
  connected: boolean;
  isAdmin: boolean;
  onBack: () => void;
  onCreateRoom: (name: string) => Promise<boolean>;
  onJoinRoom: (roomId: string, name: string) => Promise<boolean>;
  onLeaveRoom: () => void | Promise<void>;
  onStartGame: () => Promise<boolean>;
  onClearError: () => void;
}

/** Sharp-edged, theme-aware Create / Join / Waiting Room Lobby for online multiplayer. */
export function OnlineLobby({
  session,
  snapshot,
  error,
  configWarning,
  loading,
  connected,
  isAdmin,
  onBack,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onStartGame,
  onClearError,
}: OnlineLobbyProps) {
  const isDark = useSiteTheme() === "mono";
  const [tab, setTab] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [roomIdInput, setRoomIdInput] = useState("");
  const [copied, setCopied] = useState(false);

  const handleCopyId = async () => {
    if (!snapshot?.roomId) return;
    try {
      await navigator.clipboard.writeText(snapshot.roomId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreateRoom(name.trim() || "Admin");
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roomIdInput.trim().toUpperCase();
    if (!cleaned) return;
    await onJoinRoom(cleaned, name.trim() || "Player");
  };

  const cardClass = isDark
    ? "bg-[#0d1628]/92 border-[#d4af5e]/60 shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
    : "bg-white/94 border-[#b8923e]/60 shadow-[0_20px_50px_rgba(15,23,42,0.14)]";

  const inputClass = isDark
    ? "bg-[#091326] border-[#2d3c56] focus:border-[#d4af5e] text-[#f8fafc] placeholder-[#64748b]"
    : "bg-[#f8fafc] border-[#cbd5e1] focus:border-[#0f172a] text-[#0f172a] placeholder-[#94a3b8]";

  const primaryBtnStyle = isDark
    ? { backgroundColor: "#f0cf7b", color: "#091326" }
    : { backgroundColor: "#0f172a", color: "#ffffff" };

  // === WAITING LOBBY (inside a room) ===
  if (session && snapshot) {
    const canStart = isAdmin && snapshot.members.length >= 2 && !loading;

    return (
      <main className="relative z-10 h-full w-full max-w-2xl mx-auto px-3 sm:px-6 py-3 sm:py-6 flex items-center justify-center overflow-hidden">
        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className={`w-full border rounded-none p-4 sm:p-7 backdrop-blur-md ${cardClass}`}
        >
          {/* Header */}
          <div
            className={`flex items-center justify-between gap-2 pb-3 mb-4 border-b ${
              isDark ? "border-[#d4af5e]/30" : "border-[#b8923e]/30"
            }`}
          >
            <div>
              <p
                className={`text-[10px] font-bold uppercase tracking-[0.22em] ${
                  isDark ? "text-[#d4af5e]" : "text-[#8a6113]"
                }`}
              >
                {connected ? "Live Room" : "Connecting..."}
              </p>
              <h2
                style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
                className={`text-lg sm:text-2xl font-bold uppercase tracking-wider ${
                  isDark ? "text-[#f7eccb]" : "text-[#0f172a]"
                }`}
              >
                Waiting Lobby
              </h2>
            </div>

            <button
              onClick={onLeaveRoom}
              className={`px-3 py-1.5 border rounded-none text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors ${
                isDark
                  ? "border-[#d4af5e]/50 text-[#f4e7c3] hover:bg-white/10"
                  : "border-[#cbd5e1] text-[#334155] hover:bg-[#f1f5f9]"
              }`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Leave</span>
            </button>
          </div>

          {/* Room ID Display */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 mb-4 border rounded-none ${
              isDark
                ? "bg-[#091326] border-[#d4af5e]/45"
                : "bg-[#fef9e7] border-[#b8923e]/50"
            }`}
          >
            <div>
              <span
                className={`block text-[10px] font-bold uppercase tracking-[0.2em] ${
                  isDark ? "text-[#94a3b8]" : "text-[#64748b]"
                }`}
              >
                Share Room ID
              </span>
              <span
                style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
                className={`text-2xl sm:text-3xl font-extrabold tracking-[0.22em] select-all ${
                  isDark ? "text-[#f0cf7b]" : "text-[#0f172a]"
                }`}
              >
                {snapshot.roomId}
              </span>
            </div>

            <button
              onClick={handleCopyId}
              style={primaryBtnStyle}
              className="px-4 py-2 rounded-none text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 hover:opacity-92 transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy ID</span>
                </>
              )}
            </button>
          </div>

          {/* Player Roster */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span
                className={`text-[10px] font-bold uppercase tracking-[0.18em] flex items-center gap-1.5 ${
                  isDark ? "text-[#cbd5e1]" : "text-[#475569]"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Players Joined
              </span>
              <span
                className={`text-xs font-extrabold tabular-nums ${
                  isDark ? "text-[#f0cf7b]" : "text-[#0f172a]"
                }`}
              >
                {snapshot.members.length} / {snapshot.maxPlayers}
              </span>
            </div>

            <div
              className={`border rounded-none divide-y ${
                isDark
                  ? "border-white/12 divide-white/10 bg-[#091326]/70"
                  : "border-[#cbd5e1] divide-[#e2e8f0] bg-white/80"
              }`}
            >
              {snapshot.members.map((m, idx) => {
                const accent = getAvatarPreset(m.avatarId).color;
                const isSelf = m.id === session.playerId;
                return (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2 ${
                      isSelf
                        ? isDark
                          ? "bg-[#d4af5e]/12"
                          : "bg-[#fef9e7]"
                        : ""
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`text-[11px] font-bold tabular-nums w-4 ${
                          isDark ? "text-[#94a3b8]" : "text-[#64748b]"
                        }`}
                      >
                        {idx + 1}.
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: accent }}
                      />
                      <span
                        className={`text-sm font-bold truncate ${
                          isDark ? "text-[#f8fafc]" : "text-[#0f172a]"
                        }`}
                      >
                        {m.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSelf && (
                        <span
                          className={`px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider border rounded-none ${
                            isDark
                              ? "border-white/25 text-[#cbd5e1]"
                              : "border-[#cbd5e1] text-[#475569]"
                          }`}
                        >
                          You
                        </span>
                      )}
                      {m.isAdmin && (
                        <span
                          className={`px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider rounded-none flex items-center gap-1 ${
                            isDark
                              ? "bg-[#d4af5e] text-[#091326]"
                              : "bg-[#0f172a] text-[#fef9e7]"
                          }`}
                        >
                          <Crown className="w-2.5 h-2.5" />
                          Admin
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {configWarning && (
            <div className="mb-3 px-3 py-2 border border-[#f59e0b]/60 bg-[#f59e0b]/12 text-[11px] font-semibold leading-snug text-[#f59e0b] rounded-none">
              {configWarning}
            </div>
          )}

          {error && (
            <p className="text-xs font-bold text-[#ef4444] mb-3">{error}</p>
          )}

          {/* Admin Start / Player Wait Footer */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
            {isAdmin ? (
              <>
                <span
                  className={`text-[11px] sm:text-xs font-medium ${
                    isDark ? "text-[#94a3b8]" : "text-[#475569]"
                  }`}
                >
                  {snapshot.members.length < 2
                    ? "Need at least 2 players to start"
                    : "Ready! Start when everyone has joined."}
                </span>
                <button
                  onClick={onStartGame}
                  disabled={!canStart}
                  style={primaryBtnStyle}
                  className="shrink-0 px-6 py-2.5 rounded-none text-xs font-extrabold uppercase tracking-widest flex items-center gap-2 hover:opacity-92 disabled:opacity-45 transition cursor-pointer disabled:cursor-not-allowed"
                >
                  <Play className="w-3.5 h-3.5" />
                  Start Game
                </button>
              </>
            ) : (
              <div
                className={`w-full py-2 text-center text-xs font-bold uppercase tracking-[0.14em] ${
                  isDark ? "text-[#f0cf7b]" : "text-[#8a6113]"
                }`}
              >
                Waiting for admin to start the game...
              </div>
            )}
          </div>
        </motion.div>
      </main>
    );
  }

  // === CREATE / JOIN ENTRY SCREEN ===
  return (
    <main className="relative z-10 h-full w-full max-w-md mx-auto px-3 sm:px-6 py-4 flex items-center justify-center overflow-hidden">
      <motion.div
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className={`w-full border rounded-none p-5 sm:p-7 backdrop-blur-md ${cardClass}`}
      >
        {/* Header */}
        <div
          className={`flex items-center gap-3 pb-3.5 mb-4 border-b ${
            isDark ? "border-[#d4af5e]/30" : "border-[#b8923e]/30"
          }`}
        >
          <button
            onClick={onBack}
            className={`w-9 h-9 rounded-none border flex items-center justify-center cursor-pointer transition-colors ${
              isDark
                ? "border-[#d4af5e]/60 bg-[#091326] hover:bg-[#152646] text-[#f0cf7b]"
                : "border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#e2e8f0] text-[#0f172a]"
            }`}
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2
              style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
              className={`text-lg sm:text-xl font-bold uppercase tracking-wider ${
                isDark ? "text-[#f7eccb]" : "text-[#0f172a]"
              }`}
            >
              Online Room
            </h2>
            <p
              className={`text-[11px] font-medium ${
                isDark ? "text-[#94a3b8]" : "text-[#64748b]"
              }`}
            >
              Play with 2–6 friends from anywhere
            </p>
          </div>
        </div>

        {/* Create / Join Switcher */}
        <div
          className={`grid grid-cols-2 border rounded-none mb-5 ${
            isDark ? "border-[#d4af5e]/45" : "border-[#cbd5e1]"
          }`}
        >
          {(["create", "join"] as const).map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTab(t);
                  onClearError();
                }}
                style={active ? primaryBtnStyle : undefined}
                className={`py-2.5 text-xs font-extrabold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                  active
                    ? ""
                    : isDark
                    ? "bg-transparent text-[#cbd5e1] hover:bg-white/5"
                    : "bg-transparent text-[#475569] hover:bg-[#f1f5f9]"
                }`}
              >
                {t === "create" ? "Create Room" : "Join Room"}
              </button>
            );
          })}
        </div>

        {tab === "create" ? (
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <div>
              <label
                className={`block text-[10px] font-bold uppercase tracking-[0.16em] mb-1.5 ${
                  isDark ? "text-[#cbd5e1]" : "text-[#475569]"
                }`}
              >
                Your Name (Admin)
              </label>
              <input
                type="text"
                maxLength={14}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className={`w-full px-3.5 py-2.5 rounded-none border text-sm font-semibold focus:outline-none transition-colors ${inputClass}`}
              />
            </div>

            {error && <p className="text-xs font-bold text-[#ef4444]">{error}</p>}

            <button
              type="submit"
              disabled={loading || !name.trim()}
              style={primaryBtnStyle}
              className="w-full py-3 rounded-none text-xs font-extrabold uppercase tracking-[0.16em] hover:opacity-92 disabled:opacity-45 transition cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? "Creating..." : "Create Room & Get ID"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="flex flex-col gap-4">
            <div>
              <label
                className={`block text-[10px] font-bold uppercase tracking-[0.16em] mb-1.5 ${
                  isDark ? "text-[#cbd5e1]" : "text-[#475569]"
                }`}
              >
                Room ID
              </label>
              <input
                type="text"
                maxLength={8}
                required
                value={roomIdInput}
                onChange={(e) =>
                  setRoomIdInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))
                }
                placeholder="e.g. DR4M8K"
                style={{ fontFamily: "var(--font-orbitron), system-ui, sans-serif" }}
                className={`w-full px-3.5 py-2.5 rounded-none border text-sm font-bold tracking-[0.18em] uppercase focus:outline-none transition-colors ${inputClass}`}
              />
            </div>

            <div>
              <label
                className={`block text-[10px] font-bold uppercase tracking-[0.16em] mb-1.5 ${
                  isDark ? "text-[#cbd5e1]" : "text-[#475569]"
                }`}
              >
                Your Name
              </label>
              <input
                type="text"
                maxLength={14}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className={`w-full px-3.5 py-2.5 rounded-none border text-sm font-semibold focus:outline-none transition-colors ${inputClass}`}
              />
            </div>

            {error && <p className="text-xs font-bold text-[#ef4444]">{error}</p>}

            <button
              type="submit"
              disabled={loading || !name.trim() || roomIdInput.trim().length < 4}
              style={primaryBtnStyle}
              className="w-full py-3 rounded-none text-xs font-extrabold uppercase tracking-[0.16em] hover:opacity-92 disabled:opacity-45 transition cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? "Joining..." : "Join Room"}
            </button>
          </form>
        )}
      </motion.div>
    </main>
  );
}
