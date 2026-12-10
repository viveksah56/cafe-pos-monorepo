import { Router } from "express";
import { requireStaffPermission } from "@/middleware/auth.middleware";
import { requireIdempotencyKey, validateBody } from "@/middleware/validation.middleware";
import { outletController } from "@/modules/outlets/controllers/outlets.controller";
import { createOutletSchema, updateOutletSchema } from "@/modules/outlets/schema/outlets.schema";

export const outletRoutes = Router();

outletRoutes.get("/", requireStaffPermission("outlet.read"), outletController.list);
outletRoutes.post(
  "/",
  validateBody(createOutletSchema, "Invalid outlet details"),
  requireIdempotencyKey,
  outletController.create,
);
outletRoutes.get("/:outletSlug", requireStaffPermission("outlet.read"), outletController.get);
outletRoutes.patch(
  "/:outletSlug",
  validateBody(updateOutletSchema, "Invalid outlet settings"),
  requireIdempotencyKey,
  outletController.update,
);

export default outletRoutes;
