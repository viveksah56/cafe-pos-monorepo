import { Router } from "express";
import { requireIdempotencyKey, validateBody } from "@/middleware/validation.middleware";
import { credentialLimit } from "@/middleware/rate-limit.middleware";
import deviceController from "@/modules/devices/controllers/device.controller";
import { deviceExchangeSchema, deviceInputSchema } from "@/modules/devices/schema/device.schema";

export const deviceEnrollmentRoutes = Router();
export const deviceRoutes = Router();

deviceEnrollmentRoutes.post(
  "/:outletSlug/device-enrollments",
  validateBody(deviceInputSchema, "Invalid device type or station"),
  requireIdempotencyKey,
  deviceController.enroll,
);
deviceEnrollmentRoutes.delete("/:outletSlug/devices/:deviceSlug", deviceController.revoke);

deviceRoutes.post(
  "/credentials",
  credentialLimit("DEVICE_ENROLL_LIMIT", 30, true),
  validateBody(deviceExchangeSchema),
  deviceController.issueCredential,
);
deviceRoutes.get("/session", deviceController.session);
deviceRoutes.post(
  "/credentials/rotate",
  credentialLimit("DEVICE_ROTATE_LIMIT", 30, true),
  deviceController.rotateCredential,
);
