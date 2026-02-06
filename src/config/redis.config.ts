import { Redis } from "ioredis";
import { serverConfig } from "./index.js";
import logger from "./logger.config.js";

export const redisConfig = {
  host: serverConfig.REDIS_HOST,
  port: serverConfig.REDIS_PORT,
  maxRetriesPerRequest: null,
};

export const redis = new Redis(redisConfig);

redis.on("connect", () => logger.info("Connected to Redis successfully"));
redis.on("connecting", () => logger.info("Connecting to Redis..."));
redis.on("error", (err) => logger.error("Redis connection error:", err));

export const createNewRedisConnection = async () => {
  return new Redis(redisConfig);
};
