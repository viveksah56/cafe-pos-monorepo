import { Router } from "express";
import { requireIdempotencyKey, validateBody } from "@/middleware/validation.middleware";
import roleController from "@/modules/access-control/controllers/roles.controller";
import { customRoleSchema, roleUpdateSchema } from "@/modules/access-control/schema/roles.schemas";

export const roleRoutes = Router();

roleRoutes.get("/", roleController.listRoles);
roleRoutes.post(
  "/",
  validateBody(customRoleSchema, "Invalid role name or permissions"),
  requireIdempotencyKey,
  roleController.createRole,
);

roleRoutes.put(
  "/:roleSlug",
  validateBody(roleUpdateSchema, "Invalid role name or permissions"),
  requireIdempotencyKey,
  roleController.updateRole,
);
