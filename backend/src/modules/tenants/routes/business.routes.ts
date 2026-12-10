import { Router } from "express";
import { requireStaffPermission } from "@/middleware/auth.middleware";
import { requireIdempotencyKey, validateBody } from "@/middleware/validation.middleware";
import { businessController } from "@/modules/tenants/controllers/business.controller";
import { businessUpdateSchema } from "@/modules/tenants/schema/business.schemas";

export const businessRoutes = Router();

businessRoutes.get("/", requireStaffPermission("outlet.read"), businessController.get);
businessRoutes.patch(
  "/",
  validateBody(businessUpdateSchema, "Invalid business branding settings"),
  requireIdempotencyKey,
  businessController.update,
);

export default businessRoutes;
