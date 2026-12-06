import {
  ISubmission,
  Submission,
  SubmissionStatus,
} from "../models/submission.model.js";

export interface ISubmissionRepository {
  create(submissionData: Partial<ISubmission>): Promise<ISubmission>;
  findById(id: string): Promise<ISubmission | null>;
  findByProblemId(problemId: string): Promise<ISubmission[]>;
  deleteById(id: string): Promise<boolean>;
  updateStatus(
    id: string,
    status: SubmissionStatus,
  ): Promise<ISubmission | null>;
}

export class SubmissionRepository implements ISubmissionRepository {
  async create(submissionData: Partial<ISubmission>): Promise<ISubmission> {
    const submission = new Submission(submissionData);
    await submission.save();
    return submission;
  }

  async findById(id: string): Promise<ISubmission | null> {
    const submission = await Submission.findById(id);
    return submission;
  }

  async findByProblemId(problemId: string): Promise<ISubmission[]> {
    const submissions = await Submission.find({ problemId });
    return submissions;
  }

  async deleteById(id: string): Promise<boolean> {
    const result = await Submission.deleteOne({ _id: id });
    return result.deletedCount === 1;
  }

  async updateStatus(
    id: string,
    status: SubmissionStatus,
  ): Promise<ISubmission | null> {
    const submission = await Submission.findByIdAndUpdate(
      id,
      { status },
      { new: true },
    );
    return submission;
  }
}
