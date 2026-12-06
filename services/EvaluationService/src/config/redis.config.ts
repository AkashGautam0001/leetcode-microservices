// redis.config.ts
import { Redis } from "ioredis";
import { serverConfig } from "./index.js";
import logger from "./logger.config.js";

export const redis = new Redis({
  host: serverConfig.REDIS_HOST,
  port: serverConfig.REDIS_PORT,
  maxRetriesPerRequest: null,
  enableReadyCheck: true,
  retryStrategy(times) {
    return Math.min(times * 200, 3000);
  },
});

redis.on("connect", () => logger.info("Connected to Redis successfully"));
redis.on("error", (err) => logger.error("Redis connection error", err));
