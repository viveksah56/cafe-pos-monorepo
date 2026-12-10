import type { Request } from "express";
import { prisma } from "../../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { serializableTransaction } from "@/infrastructure/database/transactions";
import { newSlug } from "@/shared/resources/slug";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import {
  buildOtpAuthUri,
  decryptTotpSecret,
  encryptTotpSecret,
  generateTotpSecret,
  verifyTotpCode,
} from "@/modules/auth/mfa/services/totp.service";
import { consumeRecoveryCode, replaceRecoveryCodes } from "@/modules/auth/mfa/services/recovery-codes.service";

export async function enrollTotp(actor: StaffSession, email: string) {
  const secret = generateTotpSecret();
  const encrypted = encryptTotpSecret(actor.userSlug, secret);

  await serializableTransaction(async (tx) => {
    const existing = await tx.user_mfa_methods.findUnique({
      where: { user_slug_method_type: { user_slug: actor.userSlug, method_type: "totp" } },
    });
    if (existing?.enabled_at) {
      throw new Problem(409, "MFA_ALREADY_ENABLED", "TOTP MFA is already enabled. Disable or replace it first.");
    }
    if (existing) {
      await tx.user_mfa_methods.update({
        where: { slug: existing.slug },
        data: { encrypted_secret: encrypted, enabled_at: null, last_used_time_step: null },
      });
    } else {
      await tx.user_mfa_methods.create({
        data: {
          slug: newSlug("mfa"),
          user_slug: actor.userSlug,
          method_type: "totp",
          encrypted_secret: encrypted,
        },
      });
    }
  });

  return {
    methodType: "totp" as const,
    manualKey: secret,
    otpauthUri: buildOtpAuthUri(email, secret),
  };
}

export async function activateTotp(actor: StaffSession, code: string, req?: Request) {
  return serializableTransaction(async (tx) => {
    const method = await tx.user_mfa_methods.findUnique({
      where: { user_slug_method_type: { user_slug: actor.userSlug, method_type: "totp" } },
    });
    if (!method) {
      throw new Problem(400, "MFA_NOT_ENROLLED", "Start TOTP enrollment before activating.");
    }
    if (method.enabled_at) {
      throw new Problem(409, "MFA_ALREADY_ENABLED", "TOTP MFA is already active.");
    }
    const secret = decryptTotpSecret(actor.userSlug, method.encrypted_secret);
    const check = verifyTotpCode({ secret, code });
    if (!check.valid || check.timeStep === undefined) {
      throw new Problem(401, "MFA_CODE_INVALID", "Invalid authenticator verification code.");
    }
    await tx.user_mfa_methods.update({
      where: { slug: method.slug },
      data: {
        enabled_at: new Date(), last_used_time_step: check.timeStep,
        ...(method.encrypted_secret.startsWith("v1.") && { encrypted_secret: encryptTotpSecret(actor.userSlug, secret) }),
      },
    });
    const recoveryCodes = await replaceRecoveryCodes(tx, actor.userSlug);
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      action: "auth.mfa.enrolled",
      outcome: "success",
      targetKind: "user",
      targetSlug: actor.userSlug,
      req,
    });
    return { enabled: true, recoveryCodes };
  });
}

export async function verifyMfaFactor(userSlug: string, code: string, req?: Request): Promise<{ method: "totp" | "recovery_code" }> {
  return serializableTransaction(async (tx) => {
    const user = await tx.users.findUnique({ where: { slug: userSlug }, select: { business_slug: true, role_slug: true } });
    const method = await tx.user_mfa_methods.findUnique({
      where: { user_slug_method_type: { user_slug: userSlug, method_type: "totp" } },
    });
    if (!method?.enabled_at) {
      throw new Problem(400, "MFA_NOT_ENROLLED", "MFA is not enabled for this account.");
    }
    const secret = decryptTotpSecret(userSlug, method.encrypted_secret);
    const totpCheck = verifyTotpCode({
      secret,
      code,
      lastUsedTimeStep: method.last_used_time_step,
    });
    if (totpCheck.valid && totpCheck.timeStep !== undefined) {
      await tx.user_mfa_methods.update({
        where: { slug: method.slug },
        data: {
          last_used_time_step: totpCheck.timeStep,
          ...(method.encrypted_secret.startsWith("v1.") && { encrypted_secret: encryptTotpSecret(userSlug, secret) }),
        },
      });
      return { method: "totp" as const };
    }

    const usedRecovery = await consumeRecoveryCode(tx, userSlug, code);
    if (usedRecovery) {
      if (user) {
        await recordAudit(tx, {
          businessSlug: user.business_slug,
          actorType: "staff",
          actorUserSlug: userSlug,
          actorRoleSlug: user.role_slug,
          action: "auth.mfa.recovery_code_used",
          outcome: "success",
          targetKind: "user",
          targetSlug: userSlug,
          req,
        });
      }
      return { method: "recovery_code" as const };
    }

    if (user) {
      await recordAudit(tx, {
        businessSlug: user.business_slug,
        actorType: "staff",
        actorUserSlug: userSlug,
        actorRoleSlug: user.role_slug,
        action: "auth.mfa.verification_failed",
        outcome: "failed",
        targetKind: "user",
        targetSlug: userSlug,
        req,
      });
    }
    throw new Problem(401, "MFA_CODE_INVALID", "Invalid MFA or recovery code.");
  });
}

export async function disableTotp(actor: StaffSession, code: string, currentSessionHash?: string, req?: Request) {
  await verifyMfaFactor(actor.userSlug, code, req);
  await serializableTransaction(async (tx) => {
    await tx.user_mfa_methods.deleteMany({ where: { user_slug: actor.userSlug, method_type: "totp" } });
    await tx.mfa_recovery_codes.deleteMany({ where: { user_slug: actor.userSlug } });
    await tx.staff_sessions.deleteMany({
      where: {
        user_slug: actor.userSlug,
        ...(currentSessionHash ? { token_hash: { not: currentSessionHash } } : {}),
      },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      action: "auth.mfa.disabled",
      outcome: "success",
      targetKind: "user",
      targetSlug: actor.userSlug,
      req,
    });
  });
  return { disabled: true };
}

export async function regenerateRecoveryCodes(actor: StaffSession, totpCode: string, req?: Request) {
  const verified = await verifyMfaFactor(actor.userSlug, totpCode, req);
  if (verified.method !== "totp") {
    throw new Problem(401, "MFA_CODE_INVALID", "An active authenticator TOTP code is required to regenerate recovery codes.");
  }
  return serializableTransaction(async (tx) => {
    const codes = await replaceRecoveryCodes(tx, actor.userSlug);
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      action: "auth.mfa.recovery_codes_regenerated",
      outcome: "success",
      targetKind: "user",
      targetSlug: actor.userSlug,
      req,
    });
    return { recoveryCodes: codes };
  });
}

export async function hasActiveMfa(userSlug: string): Promise<boolean> {
  const row = await prisma.user_mfa_methods.findFirst({
    where: { user_slug: userSlug, enabled_at: { not: null } },
    select: { slug: true },
  });
  return Boolean(row);
}
