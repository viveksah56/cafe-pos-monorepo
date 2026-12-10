import { EntitlementError } from "@/modules/subscriptions/entitlements/services/entitlements.service";
import type { Request } from "express";
import { env } from "@/config/env";
import { prisma } from "../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { serializableTransaction, type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { tokenDigest } from "@/shared/security/tokens";
import type { Permission } from "@/modules/access-control/services/roles";
import { cookieName, getSession, verifyCsrf, type StaffSession } from "@/modules/auth/services/session.service";
import { recordAuditSafe, staffAuditActor } from "@/modules/audit/services/audit.service";

export function requireOrigin(req: Request) {
  const origin = req.get("origin");
  if (!origin || !env.CORS_ALLOWED_ORIGINS.has(origin)) {
    throw new Problem(403, "ORIGIN_DENIED", "The request origin is not allowed");
  }
}

export function requirePermission(actor: StaffSession, permission: Permission) {
  if (!actor.permissions.includes(permission)) {
    throw new Problem(403, "PERMISSION_DENIED", "You do not have permission to perform this action");
  }
}

export async function staffRequest(req: Request, permission: Permission, db: DatabaseTransaction = prisma) {
  const actor = await getSession(req.cookies[cookieName], db);
  if (!actor.permissions.includes(permission)) {
    await recordAuditSafe({
      ...staffAuditActor(actor),
      action: "auth.permission_denied",
      requiredPermission: permission,
      outcome: "denied",
      req,
      metadata: { method: req.method, path: typeof req.route?.path === "string" ? req.route.path : "unmatched" },
    });
    throw new Problem(403, "PERMISSION_DENIED", "You do not have permission to perform this action");
  }
  return actor;
}

export function staffMutation<T>(
  req: Request,
  permission: Permission,
  work: (db: DatabaseTransaction, actor: StaffSession) => Promise<T>,
) {
  requireOrigin(req);
  let attempted: StaffSession | undefined;
  return serializableTransaction(async (tx) => {
    const actor = await staffRequest(req, permission, tx);
    attempted = actor;
    verifyCsrf(req.get("X-CSRF-Token"), actor.csrfToken);
    return work(tx, actor);
  }).catch(async error => {
    if (attempted && error instanceof EntitlementError) {
      await recordAuditSafe({
        ...staffAuditActor(attempted), req, action: "subscription.operation_denied", outcome: "denied",
        requiredPermission: permission,
        metadata: { code: error.code, route: typeof req.route?.path === "string" ? req.route.path : "unmatched" },
      });
    }
    throw error;
  });
}

export const commandScope = (actor: StaffSession) => tokenDigest(JSON.stringify([
  actor.businessSlug, actor.userSlug, actor.roleSlug, actor.outletSlugs, actor.stationSlugs, [...actor.permissions].sort(),
]));

export function requireOutlet(actor: StaffSession, slug: string) {
  if (!actor.outletSlugs.includes(slug)) throw new Problem(404, "OUTLET_NOT_FOUND", "Outlet not found");
}
