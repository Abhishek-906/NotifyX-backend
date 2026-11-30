import { connection } from "../queues/notificationQueue";
import { notificationService } from "../modules/notifications/notificationService";
import { Worker } from "bullmq";
import { ScheduledNotification } from "../modules/scheduledNotifications/scheduledNotificationModel";
import { getIO, getUserSocketMap } from "../utils/socket";
import { Notification } from "../modules/notifications/notificationModel";

export const scheduledNotificationWorker = new Worker(
    'scheduled-notifications',
    async (job: any) => {
        const scheduledNotification = await ScheduledNotification.findOne({
            bullJobId: job.id,
        });

        if (!scheduledNotification) {
            throw new Error("Scheduled notification record not found");
        }

        if (
            scheduledNotification.status === "SENT" ||
            scheduledNotification.status === "CANCELLED"
        ) {
            return;
        }

        await ScheduledNotification.updateOne(
            { _id: scheduledNotification._id },
            { $set: { status: "PROCESSING", errorMessage: null } }
        );

        try {
            if (job.data.receiverUserIds && job.data.receiverUserIds.length === 1) {
                const notification = await notificationService.createNotification({
                    receiverUserId: job.data.receiverUserIds[0],
                    title: job.data.title,
                    message: job.data.message,
                    senderUserId: job.data.senderUserId
                });

                const io = getIO();
                const sockets = getUserSocketMap();

                const sendMessage = {
                    _id: notification._id,
                    title: notification.title,
                    message: notification.message,
                    senderUserId: notification.senderUserId,
                    createdAt: notification.createdAt,
                    receiverUserId: job.data.receiverUserIds[0],
                    isRead: false
                }

                const socketId = sockets.get(job.data.receiverUserIds[0]);

                //only emit if online
                if (socketId) {

                    io.to(socketId).emit("new_notification", sendMessage);
                    await Notification.updateOne({ _id: notification._id }, { $set: { deliveredAt: new Date() } })

                    console.log(`Notification emitted to ${job.data.receiverUserIds[0]}`);
                } else {
                    console.log(`User ${job.data.receiverUserIds[0]} is offline`);
                }

                await ScheduledNotification.updateOne({
                    bullJobId: job.id
                }, {
                    $set: { status: 'SENT', sentAt: new Date() }
                })

            } else {
                console.log("we are here::")
                const notifications = await notificationService.createNotificationForMultiUser({
                    senderUserId: job.data.senderUserId,
                    receiverUserIds: job.data.receiverUserIds,
                    title: job.data.title,
                    message: job.data.message,
                    includeHierarchy: job.data.includeHierarchy
                });

                console.log("notifications::", notifications);
                const io = getIO();
                const sockets = getUserSocketMap();

                for (const notification of notifications) {
                    const receiverUserId = notification.receiverUserId.toString();
                    const socketId = sockets.get(receiverUserId);

                    const sendMessage = {
                        _id: notification._id,
                        title: notification.title,
                        message: notification.message,
                        senderUserId: notification.senderUserId,
                        createdAt: notification.createdAt,
                        receiverUserId: receiverUserId,
                        isRead: false
                    }
                    if (socketId) {
                        io.to(socketId).emit("new_notification", sendMessage);
                        console.log(`Notification emitted to ${receiverUserId}`);
                        await Notification.updateOne({ _id: notification._id }, { $set: { deliveredAt: new Date() } })
                    } else {
                        console.log(`User ${receiverUserId} is offline`);
                    }
                }

                await ScheduledNotification.updateOne({
                    bullJobId: job.id
                }, {
                    $set: { status: 'SENT', sentAt: new Date() }
                })
            }
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : "Scheduled notification failed";

            await ScheduledNotification.updateOne(
                { _id: scheduledNotification._id },
                { $set: { status: "FAILED", errorMessage } }
            );

            throw error;
        }
    },
    {
        connection,
        concurrency: 5,
    }
)

