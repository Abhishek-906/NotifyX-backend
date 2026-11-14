import { Router } from "express";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { auditController } from "./auditController";

const auditRoutes = Router();

auditRoutes.get(
  "/",
  authMiddleware,
  roleMiddleware("SUPERADMIN", "ADMIN"),
  auditController.getAudits,
);

export default auditRoutes;
