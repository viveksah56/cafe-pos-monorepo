import type { Request } from "express";
import { prisma } from "../../../infrastructure/database/client.js";
import type { Prisma } from "@/prisma/generated/client";
import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { extractDeviceInfo, type RequestDeviceInfo } from "@/modules/devices/services/device-info";

export type AuditOutcome = "success" | "denied" | "failed";
export type AuditActorType = "staff" | "device" | "guest" | "system";

export type AuditEntry = {
  businessSlug: string;
  outletSlug?: string | null;
  actorType: AuditActorType;
  actorUserSlug?: string | null;
  actorEmail?: string | null;
  actorRoleSlug?: string | null;
  deviceSlug?: string | null;
  action: string;
  requiredPermission?: string | null;
  outcome: AuditOutcome;
  targetKind?: string | null;
  targetSlug?: string | null;
  device?: RequestDeviceInfo;
  req?: Request;
  metadata?: Prisma.InputJsonObject;
};

const SENSITIVE_KEY_PATTERN = /(password|token|secret|apikey|api_key|authorization|cookie|privatekey|private_key|passphrase|pin)/i;

export function redactAuditValue(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((item) => redactAuditValue(item, depth + 1));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SENSITIVE_KEY_PATTERN.test(key) ? "[REDACTED]" : redactAuditValue(item, depth + 1);
    }
    return out;
  }
  return value;
}

export async function recordAudit(db: DatabaseTransaction | typeof prisma, entry: AuditEntry) {
  const info = entry.device ?? (entry.req ? extractDeviceInfo(entry.req) : undefined);
  const safeMetadata = (entry.metadata ? redactAuditValue(entry.metadata) : {}) as Prisma.InputJsonObject;
  await db.audit_logs.create({
    data: {
      slug: newSlug("audit"),
      business_slug: entry.businessSlug,
      outlet_slug: entry.outletSlug ?? null,
      actor_type: entry.actorType,
      actor_user_slug: entry.actorUserSlug ?? null,
      actor_email: entry.actorEmail ?? null,
      actor_role_slug: entry.actorRoleSlug ?? null,
      device_slug: entry.deviceSlug ?? null,
      action: entry.action,
      required_permission: entry.requiredPermission ?? null,
      outcome: entry.outcome,
      target_kind: entry.targetKind ?? null,
      target_slug: entry.targetSlug ?? null,
      request_ref: info?.requestRef ?? null,
      ip_address: info?.ipAddress ?? null,
      user_agent: info?.userAgent ?? null,
      device_type: info?.deviceType ?? null,
      device_os: info?.deviceOs ?? null,
      device_browser: info?.deviceBrowser ?? null,
      metadata: safeMetadata,
    },
  });
}

export async function recordAuditSafe(entry: AuditEntry) {
  try {
    await recordAudit(prisma, entry);
  } catch {
    // Audit persistence for failed/denied attempts should not mask the primary error response.
  }
}

export function staffAuditActor(actor: StaffSession) {
  return {
    businessSlug: actor.businessSlug,
    actorType: "staff" as const,
    actorUserSlug: actor.userSlug,
    actorRoleSlug: actor.roleSlug,
  };
}
