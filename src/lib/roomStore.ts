import { randomBytes } from "node:crypto";
import { AVATAR_PRESETS } from "@/data/avatars";
import {
  advanceAfterReveal,
  createMatchState,
  evaluateRound,
  getFirstTurnPhase,
  startRoundReveal,
} from "@/lib/gameEngine";
import type { AttributeKey, CharacterCard, GameState, PlayerConfig } from "@/types/game";
import type { RoomActionPayload, RoomMember, RoomSnapshot, RoomStatus } from "@/types/room";

export const MAX_ROOM_PLAYERS = 6;
export const MIN_ROOM_PLAYERS = 2;
const ROOM_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const COUNTDOWN_DURATION_MS = 1280;
const COLLECTING_DURATION_MS = 220;

const ROOM_ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous 0/O/1/I

interface InternalMember extends RoomMember {
  token: string;
}

type Subscriber = (snapshot: RoomSnapshot) => void;

interface InternalRoom {
  roomId: string;
  status: RoomStatus;
  adminId: string;
  members: InternalMember[];
  gameState: GameState | null;
  countdownEndsAt: number | null;
  version: number;
  updatedAt: number;
  subscribers: Map<string, Set<Subscriber>>;
  timers: Set<ReturnType<typeof setTimeout>>;
}

// Hidden placeholder card returned to clients for opponents' face-down decks/cards
const HIDDEN_CARD: CharacterCard = {
  id: "doraemon",
  code: "#??",
  name: "Hidden",
  title: "",
  rarity: "Common",
  tagline: "",
  signatureItem: "",
  themeColor: "#334155",
  accentColor: "#94a3b8",
  cardBg: "#0f172a",
  artBg: "#0f172a",
  attributes: {
    strength: 0,
    height: 0,
    weight: 0,
    speed: 0,
    intelligence: 0,
    power: 0,
    gadgets: 0,
  },
};

declare global {
  var __doraemonRooms: Map<string, InternalRoom> | undefined;
}

function getRoomsMap(): Map<string, InternalRoom> {
  if (!globalThis.__doraemonRooms) {
    globalThis.__doraemonRooms = new Map<string, InternalRoom>();
  }
  return globalThis.__doraemonRooms;
}

function cleanupExpiredRooms() {
  const rooms = getRoomsMap();
  const now = Date.now();
  for (const [id, room] of rooms.entries()) {
    if (now - room.updatedAt > ROOM_TTL_MS && room.subscribers.size === 0) {
      clearRoomTimers(room);
      rooms.delete(id);
    }
  }
}

function clearRoomTimers(room: InternalRoom) {
  for (const t of room.timers) {
    clearTimeout(t);
  }
  room.timers.clear();
}

function scheduleRoomTimer(room: InternalRoom, fn: () => void, ms: number) {
  const handle = setTimeout(() => {
    room.timers.delete(handle);
    fn();
  }, ms);
  room.timers.add(handle);
}

function generateRoomId(): string {
  const rooms = getRoomsMap();
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const bytes = randomBytes(6);
    let code = "";
    for (let i = 0; i < 6; i += 1) {
      code += ROOM_ID_ALPHABET[bytes[i] % ROOM_ID_ALPHABET.length];
    }
    if (!rooms.has(code)) return code;
  }
  return `R${Date.now().toString(36).slice(-5).toUpperCase()}`;
}

function generateId(prefix: string): string {
  return `${prefix}-${randomBytes(6).toString("hex")}`;
}

function generateToken(): string {
  return randomBytes(16).toString("hex");
}

function normalizeRoomId(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function sanitizeName(raw: string, fallback: string): string {
  const cleaned = raw.trim().slice(0, 14);
  return cleaned || fallback;
}

/**
 * Redacts private cards for a specific player so opponents' hidden decks
 * and unrevealed played cards are never leaked over the network.
 */
function sanitizeGameStateForPlayer(
  state: GameState,
  viewerId: string
): GameState {
  const isRevealOrOver =
    state.phase === "reveal" ||
    state.phase === "collecting" ||
    state.screen === "gameover";

  const players = state.players.map((p) => {
    const isSelf = p.id === viewerId;
    const deck = p.deck.map((card, idx) => {
      if (isSelf && idx === 0 && (state.phase === "choosing" || state.phase === "countdown")) {
        return card;
      }
      if (isSelf && state.phase === "turn_intro" && idx === 0) {
        return HIDDEN_CARD;
      }
      return HIDDEN_CARD;
    });
    return { ...p, deck };
  });

  const playedCards: Record<string, CharacterCard> = {};
  for (const [pid, card] of Object.entries(state.playedCards)) {
    if (isRevealOrOver || pid === viewerId) {
      playedCards[pid] = card;
    } else {
      playedCards[pid] = HIDDEN_CARD;
    }
  }

  return {
    ...state,
    players,
    playedCards,
    pot: state.pot.map(() => HIDDEN_CARD),
    leftoverCards: [],
  };
}

function buildSnapshot(room: InternalRoom, viewerId: string): RoomSnapshot {
  const members: RoomMember[] = room.members.map((m) => ({
    id: m.id,
    name: m.name,
    avatarId: m.avatarId,
    isAdmin: m.id === room.adminId,
    joinedAt: m.joinedAt,
  }));

  return {
    roomId: room.roomId,
    status: room.status,
    adminId: room.adminId,
    maxPlayers: MAX_ROOM_PLAYERS,
    members,
    gameState: room.gameState
      ? sanitizeGameStateForPlayer(room.gameState, viewerId)
      : null,
    countdownEndsAt: room.countdownEndsAt,
    version: room.version,
  };
}

function broadcast(room: InternalRoom) {
  room.version += 1;
  room.updatedAt = Date.now();
  for (const [playerId, listeners] of room.subscribers.entries()) {
    const snap = buildSnapshot(room, playerId);
    for (const cb of listeners) {
      try {
        cb(snap);
      } catch {
        // Ignore closed stream listener
      }
    }
  }
}

function requireRoom(rawRoomId: string): InternalRoom {
  cleanupExpiredRooms();
  const roomId = normalizeRoomId(rawRoomId);
  const room = getRoomsMap().get(roomId);
  if (!room) {
    throw new RoomError("Room not found. Please check the Room ID.", 404);
  }
  return room;
}

function requireMember(
  room: InternalRoom,
  playerId: string,
  token: string
): InternalMember {
  const member = room.members.find((m) => m.id === playerId && m.token === token);
  if (!member) {
    throw new RoomError("Unauthorized player session.", 401);
  }
  return member;
}

export class RoomError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function createRoom(adminNameRaw: string) {
  cleanupExpiredRooms();
  const roomId = generateRoomId();
  const playerId = generateId("p");
  const token = generateToken();
  const name = sanitizeName(adminNameRaw, "Admin");

  const admin: InternalMember = {
    id: playerId,
    name,
    avatarId: AVATAR_PRESETS[0].id,
    isAdmin: true,
    joinedAt: Date.now(),
    token,
  };

  const room: InternalRoom = {
    roomId,
    status: "lobby",
    adminId: playerId,
    members: [admin],
    gameState: null,
    countdownEndsAt: null,
    version: 1,
    updatedAt: Date.now(),
    subscribers: new Map(),
    timers: new Set(),
  };

  getRoomsMap().set(roomId, room);

  return {
    session: { roomId, playerId, token, playerName: name },
    snapshot: buildSnapshot(room, playerId),
  };
}

export function joinRoom(rawRoomId: string, playerNameRaw: string) {
  const room = requireRoom(rawRoomId);

  if (room.status !== "lobby") {
    throw new RoomError("This game has already started.", 409);
  }
  if (room.members.length >= MAX_ROOM_PLAYERS) {
    throw new RoomError("Room is full (maximum 6 players).", 409);
  }

  const playerId = generateId("p");
  const token = generateToken();
  const name = sanitizeName(playerNameRaw, `Player ${room.members.length + 1}`);
  const avatarId = AVATAR_PRESETS[room.members.length % AVATAR_PRESETS.length].id;

  const member: InternalMember = {
    id: playerId,
    name,
    avatarId,
    isAdmin: false,
    joinedAt: Date.now(),
    token,
  };

  room.members.push(member);
  broadcast(room);

  return {
    session: { roomId: room.roomId, playerId, token, playerName: name },
    snapshot: buildSnapshot(room, playerId),
  };
}

export function leaveRoom(rawRoomId: string, playerId: string, token: string) {
  const rooms = getRoomsMap();
  const roomId = normalizeRoomId(rawRoomId);
  const room = rooms.get(roomId);
  if (!room) return { ok: true };

  requireMember(room, playerId, token);

  room.members = room.members.filter((m) => m.id !== playerId);
  room.subscribers.delete(playerId);

  if (room.members.length === 0) {
    clearRoomTimers(room);
    rooms.delete(roomId);
    return { ok: true };
  }

  // Promote the next earliest member if the admin left
  if (room.adminId === playerId) {
    room.adminId = room.members[0].id;
    room.members[0].isAdmin = true;
  }

  // If a match is running and the leaving player leaves < 2 active, return to lobby safely
  if (room.status === "playing" && room.gameState) {
    const nextPlayers = room.gameState.players.map((p) =>
      p.id === playerId ? { ...p, eliminated: true, deck: [] } : p
    );
    const activeLeft = nextPlayers.filter((p) => !p.eliminated && p.deck.length > 0);
    if (activeLeft.length <= 1) {
      clearRoomTimers(room);
      room.gameState = {
        ...room.gameState,
        players: nextPlayers,
        screen: "gameover",
        phase: "game_over_transition",
        winnerId: activeLeft[0]?.id ?? room.members[0].id,
      };
      room.status = "finished";
    } else {
      room.gameState = { ...room.gameState, players: nextPlayers };
      if (room.gameState.activePlayerId === playerId) {
        room.gameState = advanceAfterReveal({
          ...room.gameState,
          phase: "reveal",
        });
      }
    }
  }

  broadcast(room);
  return { ok: true };
}

function buildConfigs(room: InternalRoom): PlayerConfig[] {
  return room.members.map((m) => ({
    id: m.id,
    name: m.name,
    avatarId: m.avatarId,
    isAI: false,
  }));
}

function beginNewMatch(room: InternalRoom) {
  clearRoomTimers(room);
  const configs = buildConfigs(room);
  room.gameState = createMatchState(configs, "multi", "normal");
  room.status = "playing";
  room.countdownEndsAt = null;
  broadcast(room);

  // Move from dealing shuffle animation into first player's turn_intro automatically
  scheduleRoomTimer(
    room,
    () => {
      if (!room.gameState || room.gameState.phase !== "dealing") return;
      room.gameState = getFirstTurnPhase(room.gameState);
      broadcast(room);
    },
    2200
  );
}

export function startRoomGame(rawRoomId: string, playerId: string, token: string) {
  const room = requireRoom(rawRoomId);
  requireMember(room, playerId, token);

  if (room.adminId !== playerId) {
    throw new RoomError("Only the room admin can start the game.", 403);
  }
  if (room.members.length < MIN_ROOM_PLAYERS) {
    throw new RoomError("At least 2 players are required to start.", 400);
  }
  if (room.status === "playing") {
    return buildSnapshot(room, playerId);
  }

  beginNewMatch(room);
  return buildSnapshot(room, playerId);
}

export function performRoomAction(
  rawRoomId: string,
  playerId: string,
  token: string,
  payload: RoomActionPayload
) {
  const room = requireRoom(rawRoomId);
  requireMember(room, playerId, token);

  if (payload.action === "restart") {
    if (room.adminId !== playerId) {
      throw new RoomError("Only the room admin can restart the match.", 403);
    }
    if (room.members.length < MIN_ROOM_PLAYERS) {
      room.status = "lobby";
      room.gameState = null;
      broadcast(room);
      return buildSnapshot(room, playerId);
    }
    beginNewMatch(room);
    return buildSnapshot(room, playerId);
  }

  const gs = room.gameState;
  if (!gs || room.status !== "playing") {
    throw new RoomError("Match is not active.", 400);
  }

  if (payload.action === "flip") {
    if (gs.phase !== "turn_intro") {
      return buildSnapshot(room, playerId);
    }
    if (gs.activePlayerId !== playerId) {
      throw new RoomError("Wait for your turn to flip.", 403);
    }
    room.gameState = { ...gs, phase: "choosing" };
    broadcast(room);
    return buildSnapshot(room, playerId);
  }

  if (payload.action === "select_category") {
    if (gs.phase !== "choosing") {
      return buildSnapshot(room, playerId);
    }
    if (gs.activePlayerId !== playerId) {
      throw new RoomError("Only the active player can select a category.", 403);
    }
    const category = payload.category as AttributeKey;
    room.gameState = startRoundReveal(gs, category);
    room.countdownEndsAt = Date.now() + COUNTDOWN_DURATION_MS;
    broadcast(room);

    scheduleRoomTimer(
      room,
      () => {
        if (!room.gameState || room.gameState.phase !== "countdown") return;
        room.countdownEndsAt = null;
        room.gameState = evaluateRound(room.gameState);
        broadcast(room);
      },
      COUNTDOWN_DURATION_MS
    );

    return buildSnapshot(room, playerId);
  }

  if (payload.action === "next_round") {
    if (gs.phase !== "reveal") {
      return buildSnapshot(room, playerId);
    }
    // Admin, active player, or round winner can advance to the next round
    const canAdvance =
      room.adminId === playerId ||
      gs.activePlayerId === playerId ||
      gs.lastResult?.winnerId === playerId;
    if (!canAdvance) {
      throw new RoomError("Waiting for the admin or round winner to continue.", 403);
    }

    room.gameState = { ...gs, phase: "collecting" };
    broadcast(room);

    scheduleRoomTimer(
      room,
      () => {
        if (!room.gameState || room.gameState.phase !== "collecting") return;
        const advanced = advanceAfterReveal(room.gameState);
        room.gameState = advanced;
        if (advanced.screen === "gameover") {
          room.status = "finished";
        }
        broadcast(room);
      },
      COLLECTING_DURATION_MS
    );

    return buildSnapshot(room, playerId);
  }

  throw new RoomError("Unknown action.", 400);
}

export function getRoomSnapshot(rawRoomId: string, playerId: string, token: string) {
  const room = requireRoom(rawRoomId);
  requireMember(room, playerId, token);
  return buildSnapshot(room, playerId);
}

export function subscribeToRoom(
  rawRoomId: string,
  playerId: string,
  token: string,
  cb: Subscriber
): () => void {
  const room = requireRoom(rawRoomId);
  requireMember(room, playerId, token);

  let playerSubs = room.subscribers.get(playerId);
  if (!playerSubs) {
    playerSubs = new Set();
    room.subscribers.set(playerId, playerSubs);
  }
  playerSubs.add(cb);

  // Immediately deliver the latest snapshot
  cb(buildSnapshot(room, playerId));

  return () => {
    const subs = room.subscribers.get(playerId);
    if (!subs) return;
    subs.delete(cb);
    if (subs.size === 0) {
      room.subscribers.delete(playerId);
    }
  };
}
