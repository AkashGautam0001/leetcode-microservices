import mongoose, { Document, Schema } from "mongoose";

export enum SubmissionStatus {
  PENDING = "pending",
  COMPILING = "compiling",
  RUNNING = "running",
  ACCEPTED = "accepted",
  WRONG_ANSWER = "wrong_answer",
}

export enum SubmissionLanguage {
  C = "c",
  CPP = "cpp",
  JAVA = "java",
  PYTHON = "python",
}

export interface ISubmission extends Document {
  problemId: string;
  code: string;
  language: string;
  status: SubmissionStatus;
  createdAt: Date;
  updatedAt: Date;
}

const submissionSchema = new Schema<ISubmission>(
  {
    problemId: { type: String, required: [true, "Problem ID is required"] },
    code: { type: String, required: [true, "Code is required"] },
    language: {
      type: String,
      required: [true, "Language is required"],
      enum: Object.values(SubmissionLanguage),
    },
    status: {
      type: String,
      required: true,
      default: SubmissionStatus.PENDING,
      enum: Object.values(SubmissionStatus),
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

submissionSchema.index({ problemId: 1, status: 1 });

export const Submission = mongoose.model<ISubmission>(
  "Submission",
  submissionSchema,
);
