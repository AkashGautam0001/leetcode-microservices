import Docker from "dockerode";
import logger from "../../config/logger.config.js";

export interface CreateContainerOptions {
  imageName: string;
  cmdExecutable: string[];
  memoryLimit: number;
}

export async function createNewDockerContainer(options: CreateContainerOptions) {
  try {
    const docker = new Docker();
    const container = await docker.createContainer({
      Image: options.imageName,
      Cmd: options.cmdExecutable,
      AttachStdin: true,
      AttachStdout: true,
      AttachStderr: true,
      Tty: false,
      OpenStdin: true,
      HostConfig: {
        Memory: options.memoryLimit,
        PidsLimit: 1,
        CpuQuota: 50000,
        CpuPeriod: 100000,
        SecurityOpt: ["no-new-privileges"],
        NetworkMode: "none",
      },
    });
    logger.info("Container created successfully");
    return container;
  } catch (error) {
    logger.error("Error creating container:", error);
    return null;
  }
}
