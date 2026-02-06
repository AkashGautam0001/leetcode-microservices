import { Request, Response } from "express";
import { ISubmissionService } from "../services/submission.service.js";
import logger from "../config/logger.config.js";
import { SubmissionStatus } from "../models/submission.model.js";

export interface ISubmissionController {
  createSubmission: (req: Request, res: Response) => Promise<void>;
  getSubmissionById: (req: Request, res: Response) => Promise<void>;
  getSubmissionsByProblemId: (req: Request, res: Response) => Promise<void>;
  deleteSubmissionById: (req: Request, res: Response) => Promise<void>;
  updateSubmissionStatus: (req: Request, res: Response) => Promise<void>;
}

export class SubmissionController {
  private submissionService: ISubmissionService;
  constructor(submissionService: ISubmissionService) {
    this.submissionService = submissionService;
  }
  createSubmission = async (req: Request, res: Response) => {
    logger.info("Creating submission...,", { body: req.body });
    const submission = await this.submissionService.createSubmission(req.body);
    logger.info("Submission created successfully", { submission: submission });
    res.status(201).json({
      success: true,
      message: "Submission created successfully",
      data: submission,
    });
  };

  getSubmissionById = async (req: Request, res: Response) => {
    logger.info("Getting submission by id...,", { id: req.params.id });
    const submission = await this.submissionService.getSubmissionById(req.params.id);
    logger.info("Submission found successfully", { submission: submission });
    res.status(200).json({
      success: true,
      message: "Submission found successfully",
      data: submission,
    });
  };

  getSubmissionsByProblemId = async (req: Request, res: Response) => {
    logger.info("Getting submissions by problem id...,", { id: req.params.id });
    const submissions = await this.submissionService.getSubmissionsByProblemId(req.params.id);
    logger.info("Submissions found successfully", {
      submissions: submissions,
      count: submissions.length,
    });
    res.status(200).json({
      success: true,
      message: "Submissions found successfully",
      data: submissions,
    });
  };

  deleteSubmissionById = async (req: Request, res: Response) => {
    logger.info("Deleting submission by id...,", { id: req.params.id });
    const result = await this.submissionService.deleteSubmissionById(req.params.id);
    logger.info("Submission deleted successfully", { result: result });
    res.status(200).json({ success: true, message: "Submission deleted successfully" });
  };

  updateSubmissionStatus = async (req: Request, res: Response) => {
    logger.info("Updating submission status...,", { id: req.params.id, status: req.body.status });
    const submission = await this.submissionService.updateSubmissionStatus(
      req.params.id,
      req.body.status as SubmissionStatus,
    );
    logger.info("Submission status updated successfully", { submission: submission });
    res
      .status(200)
      .json({ success: true, message: "Submission status updated successfully", data: submission });
  };
}
