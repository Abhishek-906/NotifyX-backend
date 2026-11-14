import mongoose, { type QueryFilter } from "mongoose";
import { Audit, type AuditAction, type IAudit } from "./auditModel";

export interface CreateAuditInput {
  actorUserId: string | mongoose.Types.ObjectId;
  action: AuditAction;
  targetUserId?: string | mongoose.Types.ObjectId | null;
  metadata?: Record<string, unknown>;
}

export const auditService = {
  createAudit: async (data: CreateAuditInput) => {
    return Audit.create({
      actorUserId: data.actorUserId,
      action: data.action,
      targetUserId: data.targetUserId ?? null,
      metadata: data.metadata ?? {},
    });
  },

  getAudits: async (
    actorUserId: string | undefined,
    page: number,
    limit: number,
    action?: AuditAction,
    from?: string,
    to?: string,
  ) => {
    const filter: QueryFilter<IAudit> = {};
     
    if (actorUserId) {
      filter.actorUserId = actorUserId;
    }

    if (action) {
      filter.action = action;
    }

    if (from || to) {
      const dateFilter: { $gte?: Date; $lte?: Date } = {};

      if (from) {
        dateFilter.$gte = new Date(from);
      }

      if (to) {
        const endOfDay = new Date(to);
        endOfDay.setUTCHours(23, 59, 59, 999);
        dateFilter.$lte = endOfDay;
      }

      filter.createdAt = dateFilter;
    }
    const skip = (page - 1) * limit;

    const [audits, total] = await Promise.all([
      Audit.find(filter)
        .populate("actorUserId", "fullName email role")
        .populate("targetUserId", "fullName email role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Audit.countDocuments(filter),
    ]);

    return {
      audits,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },
};
