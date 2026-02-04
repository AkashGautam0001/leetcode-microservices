import { IProblemDetails } from "../apis/problem.api.js";
import logger from "../config/logger.config.js";
import { SubmissionLanguage } from "../models/submission.model.js";
import { submissionQueue } from "../queues/submission.queue.js";

export interface ISubmissionJob {
  submissionId: string;
  problem: IProblemDetails;
  code: string;
  language: SubmissionLanguage;
}

export const EVALUATE_SUBMISSION_JOB = "evaluate-submission";

export async function addSubmissionJob(data: ISubmissionJob): Promise<string | null> {
  try {
    const job = await submissionQueue.add(EVALUATE_SUBMISSION_JOB, data);
    logger.info("Submission job added:", job);
    return job.id || null;
  } catch (error) {
    logger.error("Failed to add submission job:", error);
    return null;
  }
}
