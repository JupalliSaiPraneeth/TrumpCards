import type { AttributeKey, GameState } from "@/types/game";

export type RoomStatus = "lobby" | "playing" | "finished";
export type RoomStorageMode = "redis" | "memory";

export interface RoomMember {
  id: string;
  name: string;
  avatarId: string;
  isAdmin: boolean;
  joinedAt: number;
}

export interface RoomSession {
  roomId: string;
  playerId: string;
  token: string;
  playerName: string;
}

export interface RoomSnapshot {
  roomId: string;
  status: RoomStatus;
  adminId: string;
  maxPlayers: number;
  members: RoomMember[];
  gameState: GameState | null;
  countdownEndsAt: number | null;
  phaseEndsAt: number | null;
  storageMode: RoomStorageMode;
  version: number;
}

export type RoomActionPayload =
  | { action: "flip" }
  | { action: "select_category"; category: AttributeKey }
  | { action: "next_round" }
  | { action: "restart" };
