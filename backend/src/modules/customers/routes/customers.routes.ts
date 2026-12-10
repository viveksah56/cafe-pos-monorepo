import { Router } from "express";
import { requireStaffPermission } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validation.middleware";
import { customersController } from "@/modules/customers/controllers/customers.controller";
import { createCustomerSchema } from "@/modules/customers/schema/customers.schema";

export const customerRoutes = Router();

customerRoutes.get("/", requireStaffPermission("order.create"), (req, res) => customersController.list(req, res));

customerRoutes.post(
  "/",
  requireStaffPermission("order.create"),
  validateBody(createCustomerSchema, "Invalid customer details"),
  (req, res) => customersController.create(req, res),
);

customerRoutes.get("/:customerSlug", requireStaffPermission("order.create"), (req, res) =>
  customersController.getBySlug(req, res),
);
