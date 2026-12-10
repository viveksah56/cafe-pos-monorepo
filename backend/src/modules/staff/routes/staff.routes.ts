import { env } from "@/config/env";
import { Router } from "express";
import { requireAllowedOrigin } from "@/middleware/auth.middleware";
import { requireIdempotencyKey, validateBody } from "@/middleware/validation.middleware";
import { credentialLimit } from "@/middleware/rate-limit.middleware";
import staffController from "@/modules/staff/controllers/staff.controller";
import {
  invitationAcceptance, invitationInput, membershipInput,
} from "@/modules/staff/schema/staff.schema";

export const staffRoutes = Router();

staffRoutes.post(
  "/invitations",
  validateBody(invitationInput, "Invalid staff invitation"),
  requireIdempotencyKey,
  staffController.createInvitation,
);
staffRoutes.post(
  "/invitations/accept",
  credentialLimit("INVITE_ACCEPT_LIMIT", env.RATE_LIMIT_INVITE_IP, true),
  requireAllowedOrigin,
  validateBody(invitationAcceptance),
  staffController.acceptInvitation,
);
staffRoutes.delete("/invitations/:invitationSlug", staffController.revokeInvitation);
staffRoutes.get("/memberships", staffController.listMemberships);
staffRoutes.put(
  "/memberships/:membershipSlug",
  validateBody(membershipInput, "Invalid staff membership"),
  requireIdempotencyKey,
  staffController.updateMembership,
);
staffRoutes.post("/memberships/:membershipSlug/password-reset", requireIdempotencyKey, staffController.issuePasswordReset);
