import axios, { AxiosResponse } from "axios";
import { serverConfig } from "../config/index.js";
import { InternalServerError } from "../utils/errors/app.error.js";
import logger from "../config/logger.config.js";

export interface ITestcase {
  input: string;
  output: string;
}

export interface IProblemDetails {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  editorial?: string;
  testcases: ITestcase[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IProblemResponse {
  data: IProblemDetails;
  messaege: string;
  success: boolean;
}

export async function getProblemById(problemId: string): Promise<IProblemDetails | null> {
  try {
    // TODO: Improve the axios request or response or error handling
    const response: AxiosResponse<IProblemResponse> = await axios.get(
      `${serverConfig.PROBLEM_SERVICE}/problems/${problemId}`,
    );
    if (response.data.success) return response.data.data;
    throw new InternalServerError("Failed to get problem details");
  } catch (error) {
    logger.error("Failed to get problem details:", error);
    return null;
  }
}
