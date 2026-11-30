import { AppError } from "../../utils/AppError";
import { ScheduledNotification } from "./scheduledNotificationModel";
import { scheduledNotificationQueue } from "../../queues/notificationQueue";
import { randomUUID } from "crypto";
import jwt from "jsonwebtoken";
import { User } from "../users/userModel";
import { auditService } from "../audit/auditService";


export const scheduledNotificationService = {
    createScheduledNotification: async (data: any) => {
        const { currentUser, senderUserId, title, message, scheduledFor, status, receiverUserIds, includeHierarchy, errorMessage, bullJobId, sentAt } = data;
        if (!senderUserId || !title || !message || !scheduledFor || !receiverUserIds || receiverUserIds.length === 0) {
            throw new AppError("Missing required fields", 400);
        }
        console.log("loggedInUser", currentUser.role);

        const currentUserRole = currentUser.role;

        if (currentUserRole === 'USER') {
            throw new AppError(" Authorized user", 403);
        }
        if (currentUserRole === "ADMIN") {
            for (const id of receiverUserIds) {
                const receiver = await User.findById(id);

                if (!receiver) {
                    throw new AppError("Receiver not found", 404);
                }

                if (receiver.parentId?.toString() !== senderUserId) {
                    throw new AppError(
                        "You can schedule notifications only for your own users",
                        403
                    );
                }
            }
        }

        if (!(scheduledFor instanceof Date) || Number.isNaN(scheduledFor.getTime())) {
            throw new AppError("Invalid scheduled time", 400);
        }

        if (scheduledFor.getTime() <= Date.now()) {
            throw new AppError("Scheduled time must be in the future", 400);
        }

        const jobId = `scheduled-notification-${randomUUID()}`;

        const newScheduledNotification = await ScheduledNotification.create({
            senderUserId,
            receiverUserIds,
            title,
            message,
            scheduledFor,
            status: 'SCHEDULED',
            includeHierarchy,
            errorMessage: null,
            bullJobId: null,
            sentAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        const newQueueJob = await scheduledNotificationQueue.add("send-scheduled-notification", {
            senderUserId,
            receiverUserIds,
            title,
            message,
            includeHierarchy,
            scheduledFor,
        }, {
            delay: Math.max(scheduledFor.getTime() - Date.now(), 0),
            jobId: jobId,
            attempts: 3,
            backoff: { type: "exponential", delay: 5000 },
            removeOnComplete: true,
            removeOnFail: { count: 100 },
        })

        const updatedScheduledNotification = await ScheduledNotification.findByIdAndUpdate(newScheduledNotification._id, {
            bullJobId: newQueueJob.id,
            updatedAt: new Date(),
        }, { new: true });

        await auditService.createAudit({
            actorUserId: senderUserId,
            action: "SCHEDULED_NOTIFICATION_CREATED",
            targetUserId: receiverUserIds.length === 1 ? receiverUserIds[0] : null,
            metadata: {
                notificationTitle: title,
                recipientCount: receiverUserIds.length,
                scheduledFor,
                scheduledNotificationId: newScheduledNotification._id.toString(),
            },
        });


        return updatedScheduledNotification;
    }
}


