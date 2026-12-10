import { Router } from "express";
import { requireStaffPermission } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validation.middleware";
import { mailController } from "../controllers/mail.controller.js";
import { mailDispatchSchema } from "../schema/mail.schema.js";

export const mailRoutes = Router();

mailRoutes.get("/status", requireStaffPermission("platform.manage"), (req, res) =>
  mailController.status(req, res),
);

mailRoutes.post(
  "/dispatch",
  requireStaffPermission("platform.manage"),
  validateBody(mailDispatchSchema, "Invalid email dispatch request"),
  (req, res) => mailController.sendTest(req, res),
);
