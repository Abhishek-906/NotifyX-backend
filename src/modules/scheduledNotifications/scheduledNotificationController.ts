import { Request, Response, NextFunction } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { AppError } from "../../utils/AppError";
import { scheduledNotificationService } from "./scheduledNotificationService";
import { sendResponse } from "../../utils/sendResponse";

export const scheduledNotificationController = {
    createScheduledNotification: asyncHandler(
        async (req: Request, res: Response, next: NextFunction) => {
            
            const currentUser  = (req as any).user;
            if(!currentUser){
                 return next(new AppError("Fail to identify the current user", 400));
            }
            const { title, message, scheduledFor, receiverUserIds, includeHierarchy } = req.body;
            if (!title || !message || !scheduledFor || !receiverUserIds || receiverUserIds.length === 0) {
                return next(new AppError("Missing required fields", 400));
            }
            const newScheduleNotification = await scheduledNotificationService.createScheduledNotification({
                currentUser,
                senderUserId: (req as any).user.userId,
                title,
                message,
                scheduledFor: new Date(scheduledFor),
                receiverUserIds,
                includeHierarchy: includeHierarchy || false,
            });

            return sendResponse(
                res,
                200,
                true,
                "Notification scheduled successfully",
                newScheduleNotification,
            );
        }
    )

}