
import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";

import {
  redisClient,
  isRedisAvailable,
} from "../../../shared/cache/redis";

function createRedisStore(prefix: string) {
  return new RedisStore({
    prefix,

    sendCommand: (...args: string[]) => {
      if (!isRedisAvailable()) {
        return Promise.reject(
          new Error("Rate limit store unavailable")
        );
      }

      return redisClient.sendCommand(args);
    },
  });
}

export function createRateLimiters() {
  const globalLimiter = rateLimit({
    windowMs: 60 * 1000,

    limit: 100,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    store: createRedisStore(
      "orderflow:ratelimit:global:"
    ),

    passOnStoreError: true,

    message: {
      success: false,
      message:
        "Too many requests. Please try again later.",
    },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,

    limit: 20,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    store: createRedisStore(
      "orderflow:ratelimit:auth:"
    ),

    passOnStoreError: false,

    message: {
      success: false,
      message:
        "Too many authentication attempts. Please try again later.",
    },
  });

  return {
    globalLimiter,
    authLimiter,
  };
}
