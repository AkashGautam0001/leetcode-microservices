import express from "express";
import v1Router from "./routers/v1/index.router.js";
import { serverConfig } from "./config/index.js";
import { appErrorHandler, genericErrorHandler } from "./middlewares/error.middleware.js";
import logger from "./config/logger.config.js";
import { attachCorrelationIdMiddleware } from "./middlewares/correlation.middleware.js";
import { startConsumers } from "./consumers/evaluation.consumer.js";
import { pullAllImages } from "./utils/containers/pullImage.util.js";
import { createNewDockerContainer } from "./utils/containers/createContainer.util.js";
import { PYTHON_IMAGE } from "./utils/constants.js";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/**
 * Routes
 */

app.use(attachCorrelationIdMiddleware);
app.use("/api/v1", v1Router);

/**
 * Add the error handler middleware
 */

app.use(appErrorHandler);
app.use(genericErrorHandler);

app.listen(process.env.PORT, async () => {
  logger.info(`Server running at http://localhost:${serverConfig.PORT}`);
  logger.info("Press Ctrl+C to stop server");
  await startConsumers();
  // logger.info("Consumers started");
  await pullAllImages();
  logger.info("Image pulled");

  const container = await createNewDockerContainer({
    imageName: PYTHON_IMAGE,
    cmdExecutable: ["/bin/bash", "-c", "tail -f /var/log/dmesg"],
    memoryLimit: 1024 * 1024 * 1024,
  });
  await container?.start();
  logger.info("Container started");
});
