import { Redis } from "ioredis";
import { serverConfig } from "./index.js";
import logger from "./logger.config.js";

export const redisConfig = {
  host: serverConfig.REDIS_HOST,
  port: serverConfig.REDIS_PORT,
  maxRetriesPerRequest: null,
  lazyConnect: false,
  // Reduce connection attempt frequency
  retryStrategy: (times) => {
    if (times > 10) return null; // Give up after 10 retries
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  connectTimeout: 10000,
  keepAlive: 30000,
};

export const redis = new Redis(redisConfig);

// Only log once when main connection connects
let mainConnectionLogged = false;

redis.on("connect", () => {
  if (!mainConnectionLogged) {
    logger.info("Connected to Redis successfully");
    mainConnectionLogged = true;
  }
});

redis.on("error", (err) => {
  logger.error("Redis connection error:", err);
});

redis.on("close", () => {
  mainConnectionLogged = false;
});

// Suppress verbose reconnection attempts
redis.on("reconnecting", () => {
  // Don't log reconnection attempts
});

export const createNewRedisConnection = () => {
  // Create worker connections without verbose logging
  const workerConnection = new Redis(redisConfig);
  
  // Disable logging for worker connections to reduce noise
  workerConnection.on("connect", () => {
    // Worker connected, but don't log it
  });
  
  workerConnection.on("error", (err) => {
    // Only log critical worker errors
    if (err.code && ["ECONNREFUSED", "ENOTFOUND"].includes(err.code)) {
      logger.error("Worker Redis connection error:", err);
    }
  });
  
  return workerConnection;
};
