import { randomBytes } from "node:crypto";
import { AVATAR_PRESETS } from "@/data/avatars";
import {
  advanceAfterReveal,
  createMatchState,
  evaluateRound,
  getFirstTurnPhase,
  startRoundReveal,
} from "@/lib/gameEngine";
import {
  getStorageMode,
  isServerlessRuntime,
  storageDeleteRoom,
  storageExistsRoom,
  storageGetRoom,
  storageSetRoom,
} from "@/lib/roomStorage";
import type { AttributeKey, CharacterCard, GameState, PlayerConfig } from "@/types/game";
import type { RoomActionPayload, RoomMember, RoomSnapshot, RoomStatus } from "@/types/room";

export const MAX_ROOM_PLAYERS = 6;
export const MIN_ROOM_PLAYERS = 2;
const DEALING_DURATION_MS = 2200;
const COUNTDOWN_DURATION_MS = 1280;
const COLLECTING_DURATION_MS = 220;

const ROOM_ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous 0/O/1/I

interface InternalMember extends RoomMember {
  token: string;
}

type Subscriber = (snapshot: RoomSnapshot) => void;

/** Pure JSON-serializable room record persisted in Redis or in-memory store. */
interface StoredRoom {
  roomId: string;
  status: RoomStatus;
  adminId: string;
  members: InternalMember[];
  gameState: GameState | null;
  countdownEndsAt: number | null;
  phaseEndsAt: number | null;
  version: number;
  updatedAt: number;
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
  var __doraemonRoomSubs: Map<string, Map<string, Set<Subscriber>>> | undefined;
  var __doraemonRoomTimers: Map<string, Set<ReturnType<typeof setTimeout>>> | undefined;
}

function getSubsMap(): Map<string, Map<string, Set<Subscriber>>> {
  if (!globalThis.__doraemonRoomSubs) {
    globalThis.__doraemonRoomSubs = new Map();
  }
  return globalThis.__doraemonRoomSubs;
}

function getTimersMap(): Map<string, Set<ReturnType<typeof setTimeout>>> {
  if (!globalThis.__doraemonRoomTimers) {
    globalThis.__doraemonRoomTimers = new Map();
  }
  return globalThis.__doraemonRoomTimers;
}

function clearLocalTimers(roomId: string) {
  const timers = getTimersMap().get(roomId);
  if (!timers) return;
  for (const t of timers) {
    clearTimeout(t);
  }
  timers.clear();
}

function scheduleLocalAdvance(roomId: string, delayMs: number) {
  // In Redis/serverless mode, clients wake up at phaseEndsAt and trigger lazy advancement.
  if (getStorageMode() !== "memory") return;

  const map = getTimersMap();
  let timers = map.get(roomId);
  if (!timers) {
    timers = new Set();
    map.set(roomId, timers);
  }
  const handle = setTimeout(() => {
    timers?.delete(handle);
    void (async () => {
      const room = await storageGetRoom<StoredRoom>(roomId);
      if (!room) return;
      const changed = advanceExpiredPhase(room);
      if (changed) {
        await storageSetRoom(roomId, room);
        broadcastLocal(room);
      }
    })();
  }, delayMs + 10);
  timers.add(handle);
}

async function generateRoomId(): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const bytes = randomBytes(6);
    let code = "";
    for (let i = 0; i < 6; i += 1) {
      code += ROOM_ID_ALPHABET[bytes[i] % ROOM_ID_ALPHABET.length];
    }
    const exists = await storageExistsRoom(code);
    if (!exists) return code;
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
 * Timestamp-driven lazy phase transition: works identically on serverless instances
 * (where background setTimeout callbacks freeze after returning a response) and locally.
 */
function advanceExpiredPhase(room: StoredRoom, now: number = Date.now()): boolean {
  const gs = room.gameState;
  if (!gs || room.status !== "playing" || room.phaseEndsAt === null) {
    return false;
  }
  if (now < room.phaseEndsAt) {
    return false;
  }

  if (gs.phase === "dealing") {
    room.gameState = getFirstTurnPhase(gs);
    room.phaseEndsAt = null;
    room.countdownEndsAt = null;
    room.version += 1;
    room.updatedAt = now;
    return true;
  }

  if (gs.phase === "countdown") {
    room.gameState = evaluateRound(gs);
    room.phaseEndsAt = null;
    room.countdownEndsAt = null;
    room.version += 1;
    room.updatedAt = now;
    return true;
  }

  if (gs.phase === "collecting") {
    const advanced = advanceAfterReveal(gs);
    room.gameState = advanced;
    room.phaseEndsAt = null;
    room.countdownEndsAt = null;
    if (advanced.screen === "gameover") {
      room.status = "finished";
    }
    room.version += 1;
    room.updatedAt = now;
    return true;
  }

  room.phaseEndsAt = null;
  return false;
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

function buildSnapshot(room: StoredRoom, viewerId: string): RoomSnapshot {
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
    phaseEndsAt: room.phaseEndsAt,
    storageMode: getStorageMode(),
    version: room.version,
  };
}

function broadcastLocal(room: StoredRoom) {
  const roomSubs = getSubsMap().get(room.roomId);
  if (!roomSubs) return;
  for (const [playerId, listeners] of roomSubs.entries()) {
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

async function saveAndBroadcast(room: StoredRoom) {
  room.version += 1;
  room.updatedAt = Date.now();
  await storageSetRoom(room.roomId, room);
  broadcastLocal(room);
}

export class RoomError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

async function requireRoom(rawRoomId: string): Promise<StoredRoom> {
  const roomId = normalizeRoomId(rawRoomId);
  if (!roomId) {
    throw new RoomError("Please enter a valid Room ID.", 400);
  }
  const room = await storageGetRoom<StoredRoom>(roomId);
  if (!room) {
    if (getStorageMode() === "memory" && isServerlessRuntime()) {
      throw new RoomError(
        "Room storage is not shared on this server. Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in your deployment settings and redeploy.",
        503
      );
    }
    throw new RoomError("Room not found. Please check the Room ID.", 404);
  }

  if (advanceExpiredPhase(room)) {
    await storageSetRoom(room.roomId, room);
    broadcastLocal(room);
  }
  return room;
}

function requireMember(
  room: StoredRoom,
  playerId: string,
  token: string
): InternalMember {
  const member = room.members.find((m) => m.id === playerId && m.token === token);
  if (!member) {
    throw new RoomError("Unauthorized player session.", 401);
  }
  return member;
}

export async function createRoom(adminNameRaw: string) {
  const roomId = await generateRoomId();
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

  const room: StoredRoom = {
    roomId,
    status: "lobby",
    adminId: playerId,
    members: [admin],
    gameState: null,
    countdownEndsAt: null,
    phaseEndsAt: null,
    version: 1,
    updatedAt: Date.now(),
  };

  await storageSetRoom(roomId, room);

  const configWarning =
    getStorageMode() === "memory" && isServerlessRuntime()
      ? "Multi-device rooms need UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN configured in your deployment environment variables."
      : null;

  return {
    session: { roomId, playerId, token, playerName: name },
    snapshot: buildSnapshot(room, playerId),
    warning: configWarning,
  };
}

export async function joinRoom(rawRoomId: string, playerNameRaw: string) {
  const room = await requireRoom(rawRoomId);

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
  await saveAndBroadcast(room);

  return {
    session: { roomId: room.roomId, playerId, token, playerName: name },
    snapshot: buildSnapshot(room, playerId),
  };
}

export async function leaveRoom(
  rawRoomId: string,
  playerId: string,
  token: string
) {
  const roomId = normalizeRoomId(rawRoomId);
  const room = await storageGetRoom<StoredRoom>(roomId);
  if (!room) return { ok: true };

  requireMember(room, playerId, token);

  room.members = room.members.filter((m) => m.id !== playerId);
  const roomSubs = getSubsMap().get(roomId);
  roomSubs?.delete(playerId);

  if (room.members.length === 0) {
    clearLocalTimers(roomId);
    getSubsMap().delete(roomId);
    await storageDeleteRoom(roomId);
    return { ok: true };
  }

  // Promote the next earliest member if the admin left
  if (room.adminId === playerId) {
    room.adminId = room.members[0].id;
    room.members[0].isAdmin = true;
  }

  // If a match is running and leaving leaves < 2 active, finish safely
  if (room.status === "playing" && room.gameState) {
    const nextPlayers = room.gameState.players.map((p) =>
      p.id === playerId ? { ...p, eliminated: true, deck: [] } : p
    );
    const activeLeft = nextPlayers.filter((p) => !p.eliminated && p.deck.length > 0);
    if (activeLeft.length <= 1) {
      clearLocalTimers(roomId);
      room.gameState = {
        ...room.gameState,
        players: nextPlayers,
        screen: "gameover",
        phase: "game_over_transition",
        winnerId: activeLeft[0]?.id ?? room.members[0].id,
      };
      room.phaseEndsAt = null;
      room.countdownEndsAt = null;
      room.status = "finished";
    } else {
      room.gameState = { ...room.gameState, players: nextPlayers };
      if (room.gameState.activePlayerId === playerId) {
        room.gameState = advanceAfterReveal({
          ...room.gameState,
          phase: "reveal",
        });
        room.phaseEndsAt = null;
        room.countdownEndsAt = null;
      }
    }
  }

  await saveAndBroadcast(room);
  return { ok: true };
}

function buildConfigs(room: StoredRoom): PlayerConfig[] {
  return room.members.map((m) => ({
    id: m.id,
    name: m.name,
    avatarId: m.avatarId,
    isAI: false,
  }));
}

async function beginNewMatch(room: StoredRoom) {
  clearLocalTimers(room.roomId);
  const configs = buildConfigs(room);
  room.gameState = createMatchState(configs, "multi", "normal");
  room.status = "playing";
  room.countdownEndsAt = null;
  room.phaseEndsAt = Date.now() + DEALING_DURATION_MS;
  await saveAndBroadcast(room);

  // Move from dealing shuffle animation into first player's turn_intro
  scheduleLocalAdvance(room.roomId, DEALING_DURATION_MS);
}

export async function startRoomGame(
  rawRoomId: string,
  playerId: string,
  token: string
) {
  const room = await requireRoom(rawRoomId);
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

  await beginNewMatch(room);
  return buildSnapshot(room, playerId);
}

export async function performRoomAction(
  rawRoomId: string,
  playerId: string,
  token: string,
  payload: RoomActionPayload
) {
  const room = await requireRoom(rawRoomId);
  requireMember(room, playerId, token);

  if (payload.action === "restart") {
    if (room.adminId !== playerId) {
      throw new RoomError("Only the room admin can restart the match.", 403);
    }
    if (room.members.length < MIN_ROOM_PLAYERS) {
      clearLocalTimers(room.roomId);
      room.status = "lobby";
      room.gameState = null;
      room.phaseEndsAt = null;
      room.countdownEndsAt = null;
      await saveAndBroadcast(room);
      return buildSnapshot(room, playerId);
    }
    await beginNewMatch(room);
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
    room.phaseEndsAt = null;
    await saveAndBroadcast(room);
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
    const endsAt = Date.now() + COUNTDOWN_DURATION_MS;
    room.gameState = startRoundReveal(gs, category);
    room.countdownEndsAt = endsAt;
    room.phaseEndsAt = endsAt;
    await saveAndBroadcast(room);

    scheduleLocalAdvance(room.roomId, COUNTDOWN_DURATION_MS);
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
    room.phaseEndsAt = Date.now() + COLLECTING_DURATION_MS;
    room.countdownEndsAt = null;
    await saveAndBroadcast(room);

    scheduleLocalAdvance(room.roomId, COLLECTING_DURATION_MS);
    return buildSnapshot(room, playerId);
  }

  throw new RoomError("Unknown action.", 400);
}

export async function getRoomSnapshot(
  rawRoomId: string,
  playerId: string,
  token: string
) {
  const room = await requireRoom(rawRoomId);
  requireMember(room, playerId, token);
  return buildSnapshot(room, playerId);
}

export async function subscribeToRoom(
  rawRoomId: string,
  playerId: string,
  token: string,
  cb: Subscriber
): Promise<() => void> {
  const room = await requireRoom(rawRoomId);
  requireMember(room, playerId, token);

  const subsMap = getSubsMap();
  let roomSubs = subsMap.get(room.roomId);
  if (!roomSubs) {
    roomSubs = new Map();
    subsMap.set(room.roomId, roomSubs);
  }
  let playerSubs = roomSubs.get(playerId);
  if (!playerSubs) {
    playerSubs = new Set();
    roomSubs.set(playerId, playerSubs);
  }
  playerSubs.add(cb);

  // Immediately deliver the latest snapshot
  cb(buildSnapshot(room, playerId));

  return () => {
    const rSubs = subsMap.get(room.roomId);
    const pSubs = rSubs?.get(playerId);
    if (!pSubs) return;
    pSubs.delete(cb);
    if (pSubs.size === 0) {
      rSubs?.delete(playerId);
    }
    if (rSubs && rSubs.size === 0) {
      subsMap.delete(room.roomId);
    }
  };
}
