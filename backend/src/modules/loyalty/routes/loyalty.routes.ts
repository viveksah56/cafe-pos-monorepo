import { Router } from "express";
import { requireStaffPermission } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validation.middleware";
import { loyaltyController } from "@/modules/loyalty/controllers/loyalty.controller";
import {
  loyaltyEarnSchema,
  loyaltyProgramSchema,
  loyaltyRedeemSchema,
} from "@/modules/loyalty/schema/loyalty.schema";

export const loyaltyBusinessRoutes = Router();

loyaltyBusinessRoutes.get("/programs", requireStaffPermission("order.create"), (req, res) =>
  loyaltyController.listPrograms(req, res),
);

loyaltyBusinessRoutes.post(
  "/programs",
  requireStaffPermission("catalog.manage"),
  validateBody(loyaltyProgramSchema, "Invalid loyalty program"),
  (req, res) => loyaltyController.createProgram(req, res),
);

loyaltyBusinessRoutes.get("/customers/:customerSlug", requireStaffPermission("order.create"), (req, res) =>
  loyaltyController.getCustomerLoyalty(req, res),
);

export const loyaltyOutletRoutes = Router({ mergeParams: true });

loyaltyOutletRoutes.post(
  "/loyalty/earn",
  requireStaffPermission("order.create"),
  validateBody(loyaltyEarnSchema, "Invalid loyalty earn request"),
  (req, res) => loyaltyController.earn(req, res),
);

loyaltyOutletRoutes.post(
  "/loyalty/redeem",
  requireStaffPermission("order.create"),
  validateBody(loyaltyRedeemSchema, "Invalid loyalty redeem request"),
  (req, res) => loyaltyController.redeem(req, res),
);
