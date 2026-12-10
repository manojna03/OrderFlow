
import dotenv from "dotenv";
import { createClient } from "redis";

dotenv.config();

const REDIS_URL = process.env.REDIS_URL;

if (!REDIS_URL) {
  throw new Error("REDIS_URL is not configured");
}

export const redisClient = createClient({
  url: REDIS_URL,

  disableOfflineQueue: true,

  socket: {
    connectTimeout: 2000,

    reconnectStrategy: (retries) => {
      return Math.min(
        100 * 2 ** Math.min(retries, 5),
        3000
      );
    },
  },
});

redisClient.on("connect", () => {
  console.log("Connecting to Redis");
});

redisClient.on("ready", () => {
  console.log("Redis connection ready");
});

redisClient.on("error", (error) => {
  console.error(
    "Redis connection error:",
    error.message
  );
});

redisClient.on("reconnecting", () => {
  console.log("Reconnecting to Redis");
});

redisClient.on("end", () => {
  console.log("Redis connection closed");
});

let connectionPromise: Promise<void> | null = null;

export function connectRedis(): Promise<void> {
  if (connectionPromise) {
    return connectionPromise;
  }

  if (redisClient.isOpen) {
    return Promise.resolve();
  }

  connectionPromise = redisClient
    .connect()
    .then(() => undefined)
    .finally(() => {
      connectionPromise = null;
    });

  return connectionPromise;
}

export function isRedisAvailable(): boolean {
  return redisClient.isReady;
}

export async function closeRedis(): Promise<void> {
  if (redisClient.isOpen) {
    redisClient.destroy();
  }
}
