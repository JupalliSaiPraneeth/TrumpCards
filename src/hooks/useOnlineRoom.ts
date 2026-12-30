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
  const [configWarning, setConfigWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);

  const lastAnnouncedRoundRef = useRef<number | null>(null);
  const lastPhaseRef = useRef<string | null>(null);
  const versionRef = useRef<number | null>(null);
  const snapshotRef = useRef<RoomSnapshot | null>(null);

  const applySnapshot = useCallback((next: RoomSnapshot) => {
    snapshotRef.current = next;
    versionRef.current = next.version;
    setSnapshot(next);
    setConnected(true);
  }, []);

  const clearSessionState = useCallback((nextError?: string) => {
    saveSession(null);
    snapshotRef.current = null;
    versionRef.current = null;
    setSession(null);
    setSnapshot(null);
    setConnected(false);
    setConfigWarning(null);
    setCountdownValue(null);
    if (nextError) setError(nextError);
  }, []);

  // Restore active tab's room session (sessionStorage keeps separate tabs independent)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = loadSession();
      if (saved) setSession(saved);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Fetch latest room snapshot (with optional version check to minimize Redis reads/payload)
  const fetchSnapshot = useCallback(
    async (activeSession: RoomSession, skipVersionCheck = false) => {
      const cur = snapshotRef.current;
      const curSelf = cur?.gameState?.players.find(
        (p) => p.id === activeSession.playerId
      );
      const hasRedactedOwnCard = Boolean(
        cur?.gameState &&
          cur.gameState.phase !== "dealing" &&
          curSelf?.deck.some((c) => c.code === "#??")
      );
      const bypassSince = skipVersionCheck || hasRedactedOwnCard;
      const sinceQuery =
        !bypassSince && versionRef.current !== null
          ? `&since=${encodeURIComponent(String(versionRef.current))}`
          : "";
      const url = `/api/rooms/${encodeURIComponent(activeSession.roomId)}?playerId=${encodeURIComponent(activeSession.playerId)}&token=${encodeURIComponent(activeSession.token)}${sinceQuery}`;
      const res = await fetch(url, { cache: "no-store" });
      if (res.status === 401 || res.status === 404) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        clearSessionState(data.error ?? "Room closed or unavailable.");
        return;
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (res.status === 503 && data.error) {
          setError(data.error);
        }
        setConnected(false);
        return;
      }
      const data = (await res.json()) as {
        unchanged?: boolean;
        snapshot?: RoomSnapshot;
      };
      setConnected(true);
      if (data.snapshot) {
        applySnapshot(data.snapshot);
      }
    },
    [applySnapshot, clearSessionState]
  );

  // Sync strategy:
  // - "redis" (serverless multi-instance): smart version-checked HTTP polling + exact phaseEndsAt wakeup.
  // - "memory" (local/single-server): instant EventSource SSE push with polling fallback.
  const storageMode = snapshot?.storageMode ?? null;

  useEffect(() => {
    if (!session) return;

    // Fetch immediately on mount/session restore if we don't have a snapshot yet
    let cancelled = false;
    if (!snapshotRef.current) {
      void fetchSnapshot(session, true).catch(() => {
        if (!cancelled) setConnected(false);
      });
    }

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void fetchSnapshot(session, false).catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Use SSE only when explicitly running on single-server in-memory storage
    if (storageMode === "memory") {
      const url = `/api/rooms/${encodeURIComponent(session.roomId)}/events?playerId=${encodeURIComponent(session.playerId)}&token=${encodeURIComponent(session.token)}`;
      const es = new EventSource(url);

      es.onopen = () => {
        if (cancelled) return;
        setConnected(true);
        setError(null);
      };

      es.onmessage = (event) => {
        if (cancelled) return;
        try {
          const next = JSON.parse(event.data) as RoomSnapshot;
          applySnapshot(next);
        } catch {
          // Ignore malformed frame
        }
      };

      es.addEventListener("room_error", (event) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse((event as MessageEvent).data) as {
            error?: string;
            status?: number;
          };
          if (payload.status === 401 || payload.status === 404) {
            clearSessionState(payload.error ?? "Room closed or unavailable.");
          } else {
            setError(payload.error ?? "Room unavailable.");
          }
        } catch {
          setError("Room closed or unavailable.");
        }
        es.close();
      });

      es.onerror = () => {
        if (!cancelled) setConnected(false);
      };

      return () => {
        cancelled = true;
        document.removeEventListener("visibilitychange", onVisibility);
        es.close();
      };
    }

    // Serverless / Redis mode: adaptive version-checked polling (paused while tab is hidden)
    let timer: number | null = null;
    const scheduleNext = () => {
      if (cancelled) return;
      const cur = snapshotRef.current;
      const gs = cur?.gameState;
      const phase = gs?.phase;
      const phaseEndsAt = cur?.phaseEndsAt ?? null;
      const isLobby = !cur || cur.status === "lobby";
      const isFinished = cur?.status === "finished";
      const isMyActionTurn = Boolean(
        gs &&
          gs.activePlayerId === session.playerId &&
          (phase === "turn_intro" || phase === "choosing")
      );

      let delay = isFinished
        ? 5000
        : isLobby
          ? 1800
          : isMyActionTurn
            ? 2500
            : 1400;
      if (phaseEndsAt && (phase === "dealing" || phase === "countdown" || phase === "collecting")) {
        delay = Math.max(80, Math.min(delay, phaseEndsAt - Date.now() + 60));
      }

      timer = window.setTimeout(async () => {
        if (cancelled) return;
        if (document.hidden) {
          scheduleNext();
          return;
        }
        try {
          await fetchSnapshot(session, false);
        } catch {
          if (!cancelled) setConnected(false);
        }
        scheduleNext();
      }, delay);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [session, storageMode, applySnapshot, clearSessionState, fetchSnapshot]);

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

  const createRoom = useCallback(
    async (name: string) => {
      setError(null);
      setConfigWarning(null);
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
        applySnapshot(data.snapshot);
        setConfigWarning(data.warning ?? null);
        return true;
      } catch {
        setError("Network error while creating room.");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [applySnapshot]
  );

  const joinRoom = useCallback(
    async (roomId: string, name: string) => {
      setError(null);
      setConfigWarning(null);
      setLoading(true);
      try {
        const res = await fetch(
          `/api/rooms/${encodeURIComponent(roomId.trim().toUpperCase())}/join`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Failed to join room.");
          return false;
        }
        sound.click();
        saveSession(data.session);
        setSession(data.session);
        applySnapshot(data.snapshot);
        return true;
      } catch {
        setError("Network error while joining room.");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [applySnapshot]
  );

  const leaveRoom = useCallback(async () => {
    const current = session;
    lastAnnouncedRoundRef.current = null;
    lastPhaseRef.current = null;
    clearSessionState();
    setError(null);

    if (current) {
      await fetch(`/api/rooms/${encodeURIComponent(current.roomId)}/leave`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: current.playerId, token: current.token }),
      }).catch(() => {});
    }
  }, [session, clearSessionState]);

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
      applySnapshot(data.snapshot);
      return true;
    } catch {
      setError("Network error while starting match.");
      return false;
    } finally {
      setLoading(false);
    }
  }, [session, applySnapshot]);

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
          applySnapshot(data.snapshot);
        } else {
          const data = await res.json().catch(() => ({}));
          if (data.error) setError(data.error);
        }
      } catch {
        setError("Connection lost. Reconnecting...");
      }
    },
    [session, applySnapshot]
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

  const refreshSnapshot = useCallback(() => {
    if (!session) return;
    void fetchSnapshot(session, true).catch(() => {});
  }, [session, fetchSnapshot]);

  const isAdmin = Boolean(session && snapshot && snapshot.adminId === session.playerId);

  return {
    session,
    snapshot,
    error,
    configWarning,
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
    refreshSnapshot,
  };
}
