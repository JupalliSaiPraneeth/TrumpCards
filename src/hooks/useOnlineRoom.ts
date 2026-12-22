"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { sound } from "@/lib/sound";
import type { AttributeKey } from "@/types/game";
import type { RoomActionPayload, RoomSession, RoomSnapshot } from "@/types/room";

const SESSION_STORAGE_KEY = "doraemon_online_room_session_v1";

function loadSession(): RoomSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RoomSession>;
    if (
      typeof parsed.roomId === "string" &&
      typeof parsed.playerId === "string" &&
      typeof parsed.token === "string" &&
      typeof parsed.playerName === "string"
    ) {
      return parsed as RoomSession;
    }
    return null;
  } catch {
    return null;
  }
}

function saveSession(session: RoomSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function useOnlineRoom() {
  const [session, setSession] = useState<RoomSession | null>(null);
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);

  const lastAnnouncedRoundRef = useRef<number | null>(null);
  const lastPhaseRef = useRef<string | null>(null);

  // Restore active tab's room session (sessionStorage keeps separate tabs independent)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = loadSession();
      if (saved) setSession(saved);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Subscribe to real-time SSE stream whenever we have a valid session
  useEffect(() => {
    if (!session) return;

    const url = `/api/rooms/${encodeURIComponent(session.roomId)}/events?playerId=${encodeURIComponent(session.playerId)}&token=${encodeURIComponent(session.token)}`;
    const es = new EventSource(url);

    es.onopen = () => {
      setConnected(true);
      setError(null);
    };

    es.onmessage = (event) => {
      try {
        const next = JSON.parse(event.data) as RoomSnapshot;
        setSnapshot(next);
        setConnected(true);
      } catch {
        // Ignore malformed frame
      }
    };

    es.addEventListener("room_error", (event) => {
      try {
        const payload = JSON.parse((event as MessageEvent).data) as { error?: string };
        setError(payload.error ?? "Room closed or unavailable.");
      } catch {
        setError("Room closed or unavailable.");
      }
      saveSession(null);
      setSession(null);
      setSnapshot(null);
      setConnected(false);
      es.close();
    });

    es.onerror = () => {
      setConnected(false);
    };

    return () => {
      es.close();
      setConnected(false);
    };
  }, [session]);

  // Client-side smooth countdown ticks synchronized to server countdownEndsAt
  useEffect(() => {
    const phase = snapshot?.gameState?.phase;
    const endsAt = snapshot?.countdownEndsAt;
    if (phase !== "countdown" || !endsAt) {
      const reset = window.setTimeout(() => setCountdownValue(null), 0);
      return () => window.clearTimeout(reset);
    }

    const tick = () => {
      const remaining = endsAt - Date.now();
      if (remaining > 900) {
        setCountdownValue(3);
      } else if (remaining > 560) {
        setCountdownValue(2);
      } else if (remaining > 220) {
        setCountdownValue(1);
      } else {
        setCountdownValue(0);
      }
    };

    const t0 = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 80);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(interval);
    };
  }, [snapshot?.gameState?.phase, snapshot?.countdownEndsAt]);

  // Sound effects synced to remote state transitions
  useEffect(() => {
    const gs = snapshot?.gameState;
    if (!gs || !session) return;

    const prevPhase = lastPhaseRef.current;
    lastPhaseRef.current = gs.phase;

    if (prevPhase !== gs.phase) {
      if (gs.phase === "dealing") sound.shuffle();
      if (gs.phase === "choosing" && gs.activePlayerId === session.playerId) {
        sound.flip();
      }
      if (gs.phase === "countdown") sound.selectCategory();
      if (gs.phase === "collecting") sound.collectCards();
    }

    if (gs.phase === "reveal" && gs.lastResult) {
      if (lastAnnouncedRoundRef.current !== gs.lastResult.round) {
        lastAnnouncedRoundRef.current = gs.lastResult.round;
        if (gs.lastResult.isTie) {
          sound.tieRound();
        } else if (gs.lastResult.winnerId === session.playerId) {
          sound.winRound();
        } else {
          sound.loseRound();
        }
      }
    }

    if (gs.screen === "gameover" && prevPhase !== "game_over_transition") {
      sound.victory();
    }
  }, [snapshot?.gameState, session]);

  const createRoom = useCallback(async (name: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create room.");
        return false;
      }
      sound.click();
      saveSession(data.session);
      setSession(data.session);
      setSnapshot(data.snapshot);
      return true;
    } catch {
      setError("Network error while creating room.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const joinRoom = useCallback(async (roomId: string, name: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(roomId.trim().toUpperCase())}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to join room.");
        return false;
      }
      sound.click();
      saveSession(data.session);
      setSession(data.session);
      setSnapshot(data.snapshot);
      return true;
    } catch {
      setError("Network error while joining room.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const leaveRoom = useCallback(async () => {
    const current = session;
    saveSession(null);
    setSession(null);
    setSnapshot(null);
    setError(null);
    setCountdownValue(null);
    lastAnnouncedRoundRef.current = null;
    lastPhaseRef.current = null;

    if (current) {
      await fetch(`/api/rooms/${encodeURIComponent(current.roomId)}/leave`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: current.playerId, token: current.token }),
      }).catch(() => {});
    }
  }, [session]);

  const startGame = useCallback(async () => {
    if (!session) return false;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(session.roomId)}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: session.playerId, token: session.token }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to start game.");
        return false;
      }
      lastAnnouncedRoundRef.current = null;
      setSnapshot(data.snapshot);
      return true;
    } catch {
      setError("Network error while starting match.");
      return false;
    } finally {
      setLoading(false);
    }
  }, [session]);

  const sendAction = useCallback(
    async (payload: RoomActionPayload) => {
      if (!session) return;
      try {
        const res = await fetch(`/api/rooms/${encodeURIComponent(session.roomId)}/action`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            playerId: session.playerId,
            token: session.token,
            ...payload,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setSnapshot(data.snapshot);
        } else {
          const data = await res.json().catch(() => ({}));
          if (data.error) setError(data.error);
        }
      } catch {
        setError("Connection lost. Reconnecting...");
      }
    },
    [session]
  );

  const flip = useCallback(() => void sendAction({ action: "flip" }), [sendAction]);
  const selectCategory = useCallback(
    (category: AttributeKey) => void sendAction({ action: "select_category", category }),
    [sendAction]
  );
  const nextRound = useCallback(
    () => void sendAction({ action: "next_round" }),
    [sendAction]
  );
  const restart = useCallback(() => {
    lastAnnouncedRoundRef.current = null;
    void sendAction({ action: "restart" });
  }, [sendAction]);

  const isAdmin = Boolean(session && snapshot && snapshot.adminId === session.playerId);

  return {
    session,
    snapshot,
    error,
    setError,
    loading,
    connected: Boolean(session && connected),
    countdownValue,
    isAdmin,
    createRoom,
    joinRoom,
    leaveRoom,
    startGame,
    flip,
    selectCategory,
    nextRound,
    restart,
  };
}
