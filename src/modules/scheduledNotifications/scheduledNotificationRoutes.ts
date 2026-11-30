 import { Router } from "express";
 import { validateRequest } from "../../middlewares/validateRequest";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { scheduledNotificationController } from "./scheduledNotificationController";

const scheduledNotificationRoutes = Router();

scheduledNotificationRoutes.post('/create-scheduled-notification', authMiddleware, roleMiddleware("SUPERADMIN", "ADMIN"), scheduledNotificationController.createScheduledNotification);

export default scheduledNotificationRoutes ;