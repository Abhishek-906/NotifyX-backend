import mongoose, { Schema, Document } from "mongoose";

export type ScheduledNotificationStatus =
  | "SCHEDULED"
  | "PROCESSING"
  | "SENT"
  | "FAILED"
  | "CANCELLED";

export interface IScheduledNotification extends Document {
  senderUserId: mongoose.Types.ObjectId;
  receiverUserIds: mongoose.Types.ObjectId[];
  title: string;
  message: string;
  scheduledFor: Date;
  status: ScheduledNotificationStatus;
  bullJobId: string | null;
  sentAt: Date | null;
  includeHierarchy: boolean;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const scheduledNotificationSchema = new Schema<IScheduledNotification>(
  {
    senderUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    receiverUserIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],

    title: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    scheduledFor: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["SCHEDULED", "PROCESSING", "SENT", "FAILED", "CANCELLED"],
      default: "SCHEDULED",
    },

    bullJobId: {
      type: String,
      default: null,
    },

    sentAt: {
      type: Date,
      default: null,
    },
    includeHierarchy: {
      type: Boolean,
      default: false,
    },
    errorMessage: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const ScheduledNotification = mongoose.model<IScheduledNotification>(
  "ScheduledNotification",
  scheduledNotificationSchema
);