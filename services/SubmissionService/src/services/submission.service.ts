import { getProblemById } from "../apis/problem.api.js";
import logger from "../config/logger.config.js";
import { ISubmission, SubmissionLanguage, SubmissionStatus } from "../models/submission.model.js";
import { addSubmissionJob } from "../producers/submission.producer.js";
import { ISubmissionRepository } from "../repositories/submission.repository.js";
import { NotFoundError } from "../utils/errors/app.error.js";

export interface ISubmissionService {
  createSubmission(submissionData: Partial<ISubmission>): Promise<ISubmission>;
  getSubmissionById(id: string): Promise<ISubmission | null>;
  getSubmissionsByProblemId(problemId: string): Promise<ISubmission[]>;
  deleteSubmissionById(id: string): Promise<boolean>;
  updateSubmissionStatus(id: string, status: SubmissionStatus): Promise<ISubmission | null>;
}

export class SubmissionService implements ISubmissionService {
  private submissionRepository: ISubmissionRepository;
  constructor(submissionRepository: ISubmissionRepository) {
    this.submissionRepository = submissionRepository;
  }

  async createSubmission(submissionData: Partial<ISubmission>): Promise<ISubmission> {
    if (!submissionData.problemId) throw new Error("Problem ID is required");

    if (!submissionData.code) throw new Error("Code is required");

    if (!submissionData.language) throw new Error("Language is required");

    const problem = await getProblemById(submissionData.problemId);

    if (!problem) {
      throw new NotFoundError("Problem not found");
    }

    const submission = await this.submissionRepository.create(submissionData);

    const jobId = await addSubmissionJob({
      submissionId: submission._id.toString(),
      problem,
      code: submissionData.code,
      language: submissionData.language as SubmissionLanguage,
    });

    logger.info(`Submission job added to queue with id ${jobId}`);

    return submission;
  }

  async getSubmissionById(id: string): Promise<ISubmission | null> {
    const submission = await this.submissionRepository.findById(id);
    if (!submission) throw new NotFoundError("Submission not found");
    return submission;
  }

  async getSubmissionsByProblemId(problemId: string): Promise<ISubmission[]> {
    const submissions = await this.submissionRepository.findByProblemId(problemId);

    return submissions;
  }

  async deleteSubmissionById(id: string): Promise<boolean> {
    const result = await this.submissionRepository.deleteById(id);
    if (!result) throw new NotFoundError("Submission not found");
    return result;
  }

  async updateSubmissionStatus(id: string, status: SubmissionStatus): Promise<ISubmission | null> {
    const submission = await this.submissionRepository.updateStatus(id, status);
    if (!submission) throw new NotFoundError("Submission not found");
    return submission;
  }
}
