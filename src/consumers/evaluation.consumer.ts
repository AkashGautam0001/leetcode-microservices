import { Worker } from "bullmq";
import { SUBMISSION_QUEUE } from "../utils/constants.js";
import logger from "../config/logger.config.js";
import { createNewRedisConnection } from "../config/redis.config.js";

async function setupEvaluationConsumer() {
  try {
    const worker = new Worker(
      SUBMISSION_QUEUE,
      async (job) => {
        logger.info("Processing job:", job.data);
      },
      {
        connection: createNewRedisConnection(),
      },
    );

    worker.on("ready", () => {
      logger.info("Evaluation consumer worker ready");
    });

    worker.on("completed", (job) => {
      logger.info("Job completed:", job.id);
    });

    worker.on("failed", (job, err) => {
      logger.error("Job failed:", { jobId: job?.id, error: err.message });
    });

    worker.on("error", (error) => {
      logger.error("Worker error:", error);
    });

    worker.on("closed", () => {
      logger.info("Worker closed");
    });

    return worker;
  } catch (error) {
    logger.error("Failed to setup evaluation consumer:", error);
    throw error;
  }
}

export async function startConsumers() {
  try {
    const worker = await setupEvaluationConsumer();
    logger.info("Consumers started successfully");
    return worker;
  } catch (error) {
    logger.error("Failed to start consumers:", error);
  }
}
