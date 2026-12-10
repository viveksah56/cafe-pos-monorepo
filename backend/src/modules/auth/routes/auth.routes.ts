import { env } from "@/config/env";
import { Router } from "express";
import { requireAllowedOrigin } from "@/middleware/auth.middleware";
import { validateBody } from "@/middleware/validation.middleware";
import { credentialLimit, loginAccountLimit } from "@/middleware/rate-limit.middleware";
import authController from "@/modules/auth/controllers/auth.controller";
import { passwordChangeSchema, passwordResetSchema, tenantRegistrationSchema } from "@/modules/auth/schema/auth.schema";

export const authRoutes = Router();

authRoutes.post(
  "/register",
  credentialLimit("SIGN_UP_LIMIT", 10, true),
  requireAllowedOrigin,
  validateBody(tenantRegistrationSchema, "Invalid registration details"),
  authController.register,
);
authRoutes.post("/login", requireAllowedOrigin, credentialLimit("SIGN_IN_LIMIT", env.RATE_LIMIT_LOGIN_IP, true), loginAccountLimit, authController.login);
authRoutes.get("/session", authController.session);
authRoutes.post("/logout", requireAllowedOrigin, authController.logout);
authRoutes.post("/logout-all", requireAllowedOrigin, authController.logoutAll);
authRoutes.post(
  "/password/change",
  credentialLimit("PASSWORD_CHANGE_LIMIT", 12, true),
  requireAllowedOrigin,
  validateBody(passwordChangeSchema),
  authController.changePassword,
);
authRoutes.post(
  "/password/reset",
  credentialLimit("PASSWORD_RESET_LIMIT", env.RATE_LIMIT_RESET_IP, true),
  requireAllowedOrigin,
  validateBody(passwordResetSchema),
  authController.resetPassword,
);
authRoutes.post(
  "/forgot-password",
  credentialLimit("PASSWORD_RESET_LIMIT", env.RATE_LIMIT_RESET_IP, true),
  requireAllowedOrigin,
  authController.forgotPassword,
);
authRoutes.post(
  "/reset-password",
  credentialLimit("PASSWORD_RESET_LIMIT", env.RATE_LIMIT_RESET_IP, true),
  requireAllowedOrigin,
  authController.completeSelfServiceReset,
);
authRoutes.post(
  "/account-recovery",
  credentialLimit("PASSWORD_RESET_LIMIT", env.RATE_LIMIT_RESET_IP, true),
  requireAllowedOrigin,
  authController.requestAccountRecovery,
);
authRoutes.post("/mfa/enroll", requireAllowedOrigin, authController.enrollMfa);
authRoutes.post("/mfa/activate", requireAllowedOrigin, authController.activateMfa);
authRoutes.post("/mfa/disable", requireAllowedOrigin, authController.disableMfa);
authRoutes.post("/mfa/recovery-codes/regenerate", requireAllowedOrigin, authController.regenerateMfaRecoveryCodes);
authRoutes.post("/step-up/challenge", requireAllowedOrigin, authController.stepUpChallenge);
authRoutes.post("/step-up/verify", requireAllowedOrigin, authController.stepUpVerify);

export default authRoutes;
