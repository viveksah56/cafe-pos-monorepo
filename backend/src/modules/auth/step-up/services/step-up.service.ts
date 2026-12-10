import type { Request } from "express";
import { prisma } from "../../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { serializableTransaction } from "@/infrastructure/database/transactions";
import { newSlug } from "@/shared/resources/slug";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { verifyPassword } from "@/modules/auth/services/password";
import { hasActiveMfa, verifyMfaFactor } from "@/modules/auth/mfa/services/mfa.service";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";

const STEP_UP_TTL_MS = 5 * 60 * 1000;
const MAX_CHALLENGE_ATTEMPTS = 5;

export async function createStepUpChallenge(
  actor: StaffSession,
  sessionTokenHash: string,
  scopeAction: string,
) {
  const mfaEnrolled = await hasActiveMfa(actor.userSlug);
  const challenge = await prisma.auth_challenges.create({
    data: {
      slug: newSlug("stepup"),
      user_slug: actor.userSlug,
      purpose: "step_up",
      session_token_hash: sessionTokenHash,
      scope_action: scopeAction,
      expires_at: new Date(Date.now() + STEP_UP_TTL_MS),
    },
  });
  return {
    challengeId: challenge.slug,
    requiredFactor: mfaEnrolled ? ("totp" as const) : ("password" as const),
    expiresAt: challenge.expires_at.toISOString(),
  };
}

export async function verifyStepUpChallenge(
  actor: StaffSession,
  sessionTokenHash: string,
  challengeId: string,
  credential: string,
  req?: Request,
) {
  const challenge = await prisma.auth_challenges.findFirst({
    where: {
      slug: challengeId,
      user_slug: actor.userSlug,
      purpose: "step_up",
      session_token_hash: sessionTokenHash,
    },
  });
  if (!challenge || challenge.consumed_at || challenge.expires_at <= new Date()) {
    throw new Problem(401, "MFA_CHALLENGE_EXPIRED", "Step-up authentication challenge is invalid or expired.");
  }
  if (challenge.attempts >= MAX_CHALLENGE_ATTEMPTS) {
    throw new Problem(429, "RATE_LIMIT_EXCEEDED", "Too many failed step-up verification attempts.");
  }

  const mfaEnrolled = await hasActiveMfa(actor.userSlug);
  if (mfaEnrolled) {
    await verifyMfaFactor(actor.userSlug, credential, req);
  } else {
    const user = await prisma.users.findUnique({
      where: { slug: actor.userSlug },
      select: { password_hash: true },
    });
    const ok = await verifyPassword(credential, user?.password_hash);
    if (!ok) {
      await prisma.auth_challenges.update({
        where: { slug: challenge.slug },
        data: { attempts: { increment: 1 } },
      });
      throw new Problem(401, "INVALID_CREDENTIALS", "Invalid password for step-up verification.");
    }
  }

  const verifiedAt = new Date();
  await serializableTransaction(async (tx) => {
    const consumed = await tx.auth_challenges.updateMany({
      where: { slug: challenge.slug, consumed_at: null },
      data: { consumed_at: verifiedAt },
    });
    if (consumed.count !== 1) {
      throw new Problem(401, "MFA_CHALLENGE_EXPIRED", "Step-up challenge was already used.");
    }
    await tx.staff_sessions.updateMany({
      where: { token_hash: sessionTokenHash, user_slug: actor.userSlug },
      data: { recent_auth_at: verifiedAt },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      action: "auth.step_up.verified",
      outcome: "success",
      targetKind: "auth_challenge",
      targetSlug: challenge.slug,
      req,
      metadata: { scopeAction: challenge.scope_action ?? "" },
    });
  });

  return { verified: true, verifiedAt: verifiedAt.toISOString() };
}
