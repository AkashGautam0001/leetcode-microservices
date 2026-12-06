import { Queue, QueueEvents } from "bullmq";
import { createNewRedisConnection, redisConfig } from "../config/redis.config.js";
import logger from "../config/logger.config.js";

export const SUBMISSION_QUEUE = "submission";

export const submissionQueue = new Queue(SUBMISSION_QUEUE, {
  connection: createNewRedisConnection(),
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
  },
});

submissionQueue.on("error", (error) => {
  logger.error("Submission queue error:", error);
});

submissionQueue.on("waiting", (job) => {
  logger.info("Submission job completed:", job);
});

//TODO: Learn and implement this
export const submissionEvent = new QueueEvents(SUBMISSION_QUEUE, { connection: redisConfig });

submissionEvent.on("completed", (job) => {
  logger.info("Submission job completed:", job);
});

submissionEvent.on("failed", (job) => {
  logger.error("Submission job failed:", job);
});

submissionEvent.on("progress", (job) => {
  logger.info("Submission job progress:", job);
});

submissionEvent.on("error", (error) => {
  logger.error("Submission queue error:", error);
});
