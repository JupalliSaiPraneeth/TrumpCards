import type { RoomStorageMode } from "@/types/room";

const KEY_PREFIX = "trumpcards:room:";
export const ROOM_TTL_SECONDS = 2 * 60 * 60; // 2 hours

interface RedisConfig {
  url: string;
  token: string;
}

declare global {
  var __doraemonRoomJsonStore: Map<string, { value: string; expiresAt: number }> | undefined;
}

function getMemoryStore(): Map<string, { value: string; expiresAt: number }> {
  if (!globalThis.__doraemonRoomJsonStore) {
    globalThis.__doraemonRoomJsonStore = new Map();
  }
  return globalThis.__doraemonRoomJsonStore;
}

function getRedisConfig(): RedisConfig | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim() ||
    "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim() ||
    "";

  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export function getStorageMode(): RoomStorageMode {
  return getRedisConfig() ? "redis" : "memory";
}

export function isServerlessRuntime(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.CF_PAGES
  );
}

async function redisCommand<T>(
  config: RedisConfig,
  command: (string | number)[]
): Promise<T> {
  const res = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Redis REST error (${res.status}): ${body}`);
  }

  const data = (await res.json()) as { result?: T; error?: string };
  if (data.error) {
    throw new Error(`Redis command error: ${data.error}`);
  }
  return data.result as T;
}

function cleanupMemoryStore() {
  const store = getMemoryStore();
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(key);
    }
  }
}

export async function storageGetRoom<T>(roomId: string): Promise<T | null> {
  const key = `${KEY_PREFIX}${roomId}`;
  const config = getRedisConfig();

  if (config) {
    const raw = await redisCommand<string | null>(config, ["GET", key]);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  cleanupMemoryStore();
  const entry = getMemoryStore().get(key);
  if (!entry) return null;
  try {
    return JSON.parse(entry.value) as T;
  } catch {
    return null;
  }
}

export async function storageSetRoom<T>(roomId: string, data: T): Promise<void> {
  const key = `${KEY_PREFIX}${roomId}`;
  const serialized = JSON.stringify(data);
  const config = getRedisConfig();

  if (config) {
    await redisCommand(config, ["SET", key, serialized, "EX", ROOM_TTL_SECONDS]);
    return;
  }

  cleanupMemoryStore();
  getMemoryStore().set(key, {
    value: serialized,
    expiresAt: Date.now() + ROOM_TTL_SECONDS * 1000,
  });
}

export async function storageExistsRoom(roomId: string): Promise<boolean> {
  const key = `${KEY_PREFIX}${roomId}`;
  const config = getRedisConfig();

  if (config) {
    const exists = await redisCommand<number>(config, ["EXISTS", key]);
    return exists === 1;
  }

  cleanupMemoryStore();
  return getMemoryStore().has(key);
}

export async function storageDeleteRoom(roomId: string): Promise<void> {
  const key = `${KEY_PREFIX}${roomId}`;
  const config = getRedisConfig();

  if (config) {
    await redisCommand(config, ["DEL", key]);
    return;
  }

  getMemoryStore().delete(key);
}
