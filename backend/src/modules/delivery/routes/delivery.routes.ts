import { Router } from "express";
import { requireStaffPermission } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validation.middleware";
import { deliveryController } from "@/modules/delivery/controllers/delivery.controller";
import {
  assignCourierSchema,
  createCourierSchema,
  createDeliverySchema,
  deliveryStatusSchema,
} from "@/modules/delivery/schema/delivery.schema";

export const deliveryRoutes = Router({ mergeParams: true });

deliveryRoutes.get("/couriers", requireStaffPermission("order.create"), (req, res) =>
  deliveryController.listCouriers(req, res),
);

deliveryRoutes.post(
  "/couriers",
  requireStaffPermission("order.create"),
  validateBody(createCourierSchema, "Invalid courier details"),
  (req, res) => deliveryController.createCourier(req, res),
);

deliveryRoutes.get("/deliveries", requireStaffPermission("order.create"), (req, res) =>
  deliveryController.listDeliveries(req, res),
);

deliveryRoutes.post(
  "/deliveries",
  requireStaffPermission("order.create"),
  validateBody(createDeliverySchema, "Invalid delivery request"),
  (req, res) => deliveryController.createDelivery(req, res),
);

deliveryRoutes.post(
  "/deliveries/:deliverySlug/assign",
  requireStaffPermission("order.create"),
  validateBody(assignCourierSchema, "Invalid courier assignment"),
  (req, res) => deliveryController.assign(req, res),
);

deliveryRoutes.post(
  "/deliveries/:deliverySlug/status",
  requireStaffPermission("order.create"),
  validateBody(deliveryStatusSchema, "Invalid delivery status transition"),
  (req, res) => deliveryController.transitionStatus(req, res),
);
