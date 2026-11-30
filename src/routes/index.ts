import { Router } from "express";
import authRoutes  from "../modules/auth/authRoutes";
import notificationRoutes from "../modules/notifications/notificationRoutes"; 
import userRoutes from "../modules/users/userRoutes";
import auditRoutes from "../modules/audit/auditRoutes";
import { roleMiddleware } from "../middlewares/roleMiddleware";
import scheduledNotificationRoutes  from "../modules/scheduledNotifications/scheduledNotificationRoutes";

const routers = Router();

routers.use("/auth", authRoutes);
routers.use("/user", userRoutes );
routers.use("/notification", notificationRoutes);
routers.use("/audit", auditRoutes);
routers.use("/scheduled-notifications", scheduledNotificationRoutes);

export default  routers;
