import mongoose, { Schema, Document } from "mongoose";

export type ContactTopic =
  | "general"
  | "enterprise"
  | "support"
  | "billing"
  | "security"
  | "partnership";

export type ContactStatus = "new" | "in_review" | "resolved" | "archived";

export interface IContactSubmission extends Document {
  name: string;
  email: string;
  company?: string;
  topic: ContactTopic;
  subject: string;
  message: string;
  status: ContactStatus;
  adminNotes?: string;
  source: string;
  userAgent?: string;
  resolvedBy?: mongoose.Types.ObjectId | null;
  resolvedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ContactSubmissionSchema = new Schema<IContactSubmission>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 180,
      index: true,
    },
    company: {
      type: String,
      trim: true,
      maxlength: 140,
      default: "",
    },
    topic: {
      type: String,
      enum: ["general", "enterprise", "support", "billing", "security", "partnership"],
      default: "general",
      index: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    status: {
      type: String,
      enum: ["new", "in_review", "resolved", "archived"],
      default: "new",
      index: true,
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    source: {
      type: String,
      default: "public_contact_form",
    },
    userAgent: {
      type: String,
      default: "",
    },
    resolvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

ContactSubmissionSchema.index({ createdAt: -1 });

export default (mongoose.models.ContactSubmission as mongoose.Model<IContactSubmission>) ||
  mongoose.model<IContactSubmission>("ContactSubmission", ContactSubmissionSchema);
