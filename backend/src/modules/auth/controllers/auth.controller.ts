import { validationError } from "@/error/validation.error";
import { authResponseCodes } from "@/modules/auth/services/auth.constants";
import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { env } from "@/config/env";
import { prisma } from "@/infrastructure/database/client";
import { recordAuditSafe, staffAuditActor } from "@/modules/audit/services/audit.service";
import { serializableTransaction } from "@/infrastructure/database/transactions";
import {
  credentialsSchema, passwordChangeSchema, passwordResetSchema, tenantRegistrationSchema,
} from "@/modules/auth/schema/auth.schema";
import {
  changePassword, cookieName, getSession, revokeSession, revokeUserSessions, sessionDuration, signIn, verifyCsrf,
} from "@/modules/auth/services/session.service";
import { finishPasswordReset } from "@/modules/staff/services/staff.service";
import { registerTenant } from "@/modules/tenants/services/tenant.service";

const cookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: env.COOKIE_SAME_SITE,
  path: "/",
} as const;

class AuthController {
  async register(req: Request, res: Response) {
    const input = res.locals.validatedBody as ReturnType<typeof tenantRegistrationSchema.parse>;
    const result = await registerTenant(input);
    await recordAuditSafe({
      ...staffAuditActor(result.data),
      actorEmail: input.email,
      action: "tenant.registered",
      outcome: "success",
      targetKind: "business",
      targetSlug: result.data.businessSlug,
      outletSlug: result.data.outletSlugs[0] ?? null,
      req,
      metadata: { businessName: input.businessName, outletName: input.outletName },
    });
    const options = input.rememberDevice === false ? cookieOptions : { ...cookieOptions, maxAge: sessionDuration };
    respond.created(res.cookie(cookieName, result.token, options), { code: authResponseCodes.ACCOUNT_REGISTERED, message: "Account registered", data: result.data });
  }

  async login(req: Request, res: Response) {
    const input = credentialsSchema.safeParse(req.body);
    if (!input.success) throw validationError(input.error, "Enter a valid email and password", "INVALID_CREDENTIALS_INPUT");

    try {
      const result = await signIn(input.data.identifier, input.data.password, req.cookies[cookieName]);
      await recordAuditSafe({
        ...staffAuditActor(result.data),
        actorEmail: input.data.identifier,
        action: "auth.login",
        outcome: "success",
        targetKind: "user",
        targetSlug: result.data.userSlug,
        req,
      });
      const options = input.data.rememberDevice === false ? cookieOptions : { ...cookieOptions, maxAge: sessionDuration };
      respond.success(res.cookie(cookieName, result.token, options), { code: authResponseCodes.LOGIN_SUCCESS, message: "Signed in", data: result.data });
    } catch (error) {
      const targetUser = await prisma.users.findUnique({
        where: { email: input.data.identifier },
        select: { slug: true, business_slug: true, role_slug: true },
      });
      if (targetUser) {
        await recordAuditSafe({
          businessSlug: targetUser.business_slug,
          actorType: "staff",
          actorUserSlug: targetUser.slug,
          actorEmail: input.data.identifier,
          actorRoleSlug: targetUser.role_slug,
          action: "auth.login_failed",
          outcome: "failed",
          targetKind: "user",
          targetSlug: targetUser.slug,
          req,
        });
      }
      throw error;
    }
  }

  async session(req: Request, res: Response) {
    respond.success(res, { data: await getSession(req.cookies[cookieName]) });
  }

  async logout(req: Request, res: Response) {
    const token = req.cookies[cookieName];
    const session = await getSession(token);
    verifyCsrf(req.get("X-CSRF-Token"), session.csrfToken);
    await revokeSession(token);
    await recordAuditSafe({
      ...staffAuditActor(session),
      action: "auth.logout",
      outcome: "success",
      targetKind: "user",
      targetSlug: session.userSlug,
      req,
    });
    res.clearCookie(cookieName, cookieOptions).status(204).end();
  }

  async logoutAll(req: Request, res: Response) {
    await serializableTransaction(async (tx) => {
      const actor = await getSession(req.cookies[cookieName], tx);
      verifyCsrf(req.get("X-CSRF-Token"), actor.csrfToken);
      await revokeUserSessions(tx, actor.userSlug);
      await recordAuditSafe({
        ...staffAuditActor(actor),
        action: "auth.logout_all",
        outcome: "success",
        targetKind: "user",
        targetSlug: actor.userSlug,
        req,
      });
    });
    res.clearCookie(cookieName, cookieOptions).status(204).end();
  }

  async changePassword(req: Request, res: Response) {
    const input = res.locals.validatedBody as ReturnType<typeof passwordChangeSchema.parse>;
    await changePassword(req.cookies[cookieName], req.get("X-CSRF-Token"), input.currentPassword, input.newPassword);
    res.clearCookie(cookieName, cookieOptions).status(204).end();
  }

  async resetPassword(req: Request, res: Response) {
    const input = res.locals.validatedBody as ReturnType<typeof passwordResetSchema.parse>;
    await finishPasswordReset(input.resetToken, input.newPassword);
    res.status(204).end();
  }

  async forgotPassword(req: Request, res: Response) {
    const { requestPasswordReset } = await import("@/modules/auth/recovery/services/recovery.service");
    const email = String((req.body as Record<string, unknown>)?.email ?? "");
    respond.success(res, { data: await requestPasswordReset(email, req) });
  }

  async completeSelfServiceReset(req: Request, res: Response) {
    const { completePasswordReset } = await import("@/modules/auth/recovery/services/recovery.service");
    const body = req.body as { token?: string; newPassword?: string };
    respond.success(res, { data: await completePasswordReset(String(body.token ?? ""), String(body.newPassword ?? ""), req) });
  }

  async requestAccountRecovery(req: Request, res: Response) {
    const { requestOwnerAccountRecovery } = await import("@/modules/auth/recovery/services/recovery.service");
    const body = req.body as { email?: string; verificationEvidence?: string };
    respond.success(res, {
      data: await requestOwnerAccountRecovery(String(body.email ?? ""), String(body.verificationEvidence ?? ""), req),
    });
  }

  async enrollMfa(req: Request, res: Response) {
    const { enrollTotp } = await import("@/modules/auth/mfa/services/mfa.service");
    const { prisma } = await import("../../../infrastructure/database/client.js");
    const actor = await getSession(req.cookies[cookieName]);
    verifyCsrf(req.get("X-CSRF-Token"), actor.csrfToken);
    const user = await prisma.users.findUnique({ where: { slug: actor.userSlug }, select: { email: true } });
    respond.success(res, { data: await enrollTotp(actor, user?.email ?? actor.userSlug) });
  }

  async activateMfa(req: Request, res: Response) {
    const { activateTotp } = await import("@/modules/auth/mfa/services/mfa.service");
    const actor = await getSession(req.cookies[cookieName]);
    verifyCsrf(req.get("X-CSRF-Token"), actor.csrfToken);
    const code = String((req.body as Record<string, unknown>)?.code ?? "");
    respond.success(res, { data: await activateTotp(actor, code, req) });
  }

  async disableMfa(req: Request, res: Response) {
    const { disableTotp } = await import("@/modules/auth/mfa/services/mfa.service");
    const { tokenDigest } = await import("@/shared/security/tokens");
    const rawToken = String(req.cookies[cookieName] ?? "");
    const actor = await getSession(rawToken);
    verifyCsrf(req.get("X-CSRF-Token"), actor.csrfToken);
    const code = String((req.body as Record<string, unknown>)?.code ?? "");
    respond.success(res, { data: await disableTotp(actor, code, tokenDigest(rawToken), req) });
  }

  async regenerateMfaRecoveryCodes(req: Request, res: Response) {
    const { regenerateRecoveryCodes } = await import("@/modules/auth/mfa/services/mfa.service");
    const actor = await getSession(req.cookies[cookieName]);
    verifyCsrf(req.get("X-CSRF-Token"), actor.csrfToken);
    const code = String((req.body as Record<string, unknown>)?.code ?? "");
    respond.success(res, { data: await regenerateRecoveryCodes(actor, code, req) });
  }

  async stepUpChallenge(req: Request, res: Response) {
    const { createStepUpChallenge } = await import("@/modules/auth/step-up/services/step-up.service");
    const { tokenDigest } = await import("@/shared/security/tokens");
    const rawToken = String(req.cookies[cookieName] ?? "");
    const actor = await getSession(rawToken);
    verifyCsrf(req.get("X-CSRF-Token"), actor.csrfToken);
    const scopeAction = String((req.body as Record<string, unknown>)?.scopeAction ?? "sensitive.action");
    respond.success(res, { data: await createStepUpChallenge(actor, tokenDigest(rawToken), scopeAction) });
  }

  async stepUpVerify(req: Request, res: Response) {
    const { verifyStepUpChallenge } = await import("@/modules/auth/step-up/services/step-up.service");
    const { tokenDigest } = await import("@/shared/security/tokens");
    const rawToken = String(req.cookies[cookieName] ?? "");
    const actor = await getSession(rawToken);
    verifyCsrf(req.get("X-CSRF-Token"), actor.csrfToken);
    const body = req.body as { challengeId?: string; credential?: string };
    respond.success(res, {
      data: await verifyStepUpChallenge(actor, tokenDigest(rawToken), String(body.challengeId ?? ""), String(body.credential ?? ""), req),
    });
  }
}

const authController = new AuthController();
export default authController;
