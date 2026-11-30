import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { AppError } from "../../utils/AppError";
import { sendResponse } from "../../utils/sendResponse";
import { auditService } from "./auditService";
import type { AuditAction } from "./auditModel";

const auditActions: AuditAction[] = [
  "ACCOUNT_CREATED",
  "ACCOUNT_BLOCKED",
  "ACCOUNT_UNBLOCKED",
  "NOTIFICATION_SENT",
  "BULK_NOTIFICATION_SENT",
  "SCHEDULED_NOTIFICATION_CREATED",
];

const readQueryValue = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

const isValidDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

export const auditController = {
  getAudits: asyncHandler(async (req: Request, res: Response) => {
    const currentUser = (req as any).user;
    if (!currentUser?.userId) {
      throw new AppError("Unauthorized", 401);
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);
    const actionValue = readQueryValue(req.query.action);
    const from = readQueryValue(req.query.from);
    const to = readQueryValue(req.query.to);

    if (!Number.isInteger(page) || page < 1) {
      throw new AppError("Page must be a positive integer", 400);
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new AppError("Limit must be an integer between 1 and 100", 400);
    }

    if (actionValue && !auditActions.includes(actionValue as AuditAction)) {
      throw new AppError("Invalid audit action", 400);
    }

    if ((from && !isValidDate(from)) || (to && !isValidDate(to))) {
      throw new AppError("Dates must use YYYY-MM-DD format", 400);
    }

    if (from && to && new Date(from) > new Date(to)) {
      throw new AppError("From date cannot be after to date", 400);
    }

    const action = actionValue as AuditAction | undefined;
    const actorUserId =
      currentUser.role === "SUPERADMIN" ? undefined : currentUser.userId;
      
    const audits = await auditService.getAudits(
      actorUserId,
      page,
      limit,
      action,
      from,
      to,
    );

    return sendResponse(
      res,
      200,
      true,
      "Audit activity fetched successfully",
      audits,
    );
  }),
};
