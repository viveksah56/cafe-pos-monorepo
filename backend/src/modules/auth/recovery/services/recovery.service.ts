import type { Request } from "express";
import { prisma } from "../../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { serializableTransaction } from "@/infrastructure/database/transactions";
import { newSlug } from "@/shared/resources/slug";
import { newToken, tokenDigest } from "@/shared/security/tokens";
import { hashPassword } from "@/modules/auth/services/password";
import { recordAudit } from "@/modules/audit/services/audit.service";
import {
  getNotificationSender,
  type AuthNotificationSender,
} from "@/infrastructure/notifications/notification.service";

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

export async function requestPasswordReset(
  email: string,
  req?: Request,
  sender: AuthNotificationSender = getNotificationSender(),
) {
  const normalized = email.trim().toLowerCase();
  const user = await prisma.users.findUnique({
    where: { email: normalized },
    select: { slug: true, business_slug: true, role_slug: true, active: true, removed_at: true },
  });

  if (user && user.active && !user.removed_at) {
    const rawToken = newToken();
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await serializableTransaction(async (tx) => {
      await tx.password_reset_tokens.updateMany({
        where: { user_slug: user.slug, consumed_at: null },
        data: { consumed_at: new Date() },
      });
      await tx.password_reset_tokens.create({
        data: {
          slug: newSlug("prst"),
          user_slug: user.slug,
          token_hash: tokenDigest(rawToken),
          expires_at: expiresAt,
        },
      });
      await recordAudit(tx, {
        businessSlug: user.business_slug,
        actorType: "staff",
        actorUserSlug: user.slug,
        actorRoleSlug: user.role_slug,
        action: "auth.password_reset.requested",
        outcome: "success",
        targetKind: "user",
        targetSlug: user.slug,
        req,
      });
    });
    await sender.send({ toEmail: normalized, kind: "password_reset_requested" });
  }

  return {
    accepted: true,
    message: "If an eligible account exists, password reset instructions have been queued.",
  };
}

export async function completePasswordReset(
  token: string,
  newPassword: string,
  req?: Request,
  sender: AuthNotificationSender = getNotificationSender(),
) {
  const digest = tokenDigest(token.trim());
  const nextHash = await hashPassword(newPassword);

  const email = await serializableTransaction(async (tx) => {
    const row = await tx.password_reset_tokens.findUnique({
      where: { token_hash: digest },
      include: { users: { select: { slug: true, email: true, business_slug: true, role_slug: true, active: true, removed_at: true } } },
    });
    if (!row || row.consumed_at || row.expires_at <= new Date() || !row.users.active || row.users.removed_at) {
      throw new Problem(400, "INVALID_RESET_TOKEN", "Password reset token is invalid or expired.");
    }
    const consumed = await tx.password_reset_tokens.updateMany({
      where: { slug: row.slug, consumed_at: null },
      data: { consumed_at: new Date() },
    });
    if (consumed.count !== 1) {
      throw new Problem(400, "INVALID_RESET_TOKEN", "Password reset token has already been used.");
    }
    await tx.users.update({
      where: { slug: row.user_slug },
      data: { password_hash: nextHash },
    });
    await tx.staff_sessions.deleteMany({
      where: { user_slug: row.user_slug },
    });
    await recordAudit(tx, {
      businessSlug: row.users.business_slug,
      actorType: "staff",
      actorUserSlug: row.user_slug,
      actorRoleSlug: row.users.role_slug,
      action: "auth.password_reset.completed",
      outcome: "success",
      targetKind: "user",
      targetSlug: row.user_slug,
      req,
    });
    return row.users.email;
  });

  await sender.send({ toEmail: email, kind: "password_reset_completed" });
  return { reset: true };
}

export async function requestOwnerAccountRecovery(
  email: string,
  verificationEvidence: string,
  req?: Request,
) {
  const normalized = email.trim().toLowerCase();
  const user = await prisma.users.findUnique({
    where: { email: normalized },
    select: { slug: true, business_slug: true, role_slug: true, active: true, removed_at: true },
  });

  if (user && user.active && !user.removed_at && user.role_slug === "role-owner") {
    await serializableTransaction(async (tx) => {
      const requestRow = await tx.account_recovery_requests.create({
        data: {
          slug: newSlug("acrec"),
          user_slug: user.slug,
          business_slug: user.business_slug,
          status: "pending",
          verification_evidence: verificationEvidence.trim(),
        },
      });
      await recordAudit(tx, {
        businessSlug: user.business_slug,
        actorType: "staff",
        actorUserSlug: user.slug,
        actorRoleSlug: user.role_slug,
        action: "auth.account_recovery.requested",
        outcome: "success",
        targetKind: "account_recovery_request",
        targetSlug: requestRow.slug,
        req,
      });
    });
  }

  return {
    submitted: true,
    message: "If an eligible owner account exists, the recovery request has been recorded for verification.",
  };
}
