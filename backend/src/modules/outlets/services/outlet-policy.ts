import { requireFeature } from "@/modules/subscriptions/entitlements/services/entitlements.service";
import { operationFeatures } from "@/modules/subscriptions/entitlements/services/entitlements.constants";
import type { Request } from "express";
import { command } from "@/infrastructure/database/idempotent-command";
import { idempotencySchema, parseInput, slugSchema } from "@/shared/validation/input";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { requireOutlet, requirePermission, staffMutation, staffRequest } from "@/modules/access-control/services/auth-policy";
import type { Permission } from "@/modules/access-control/services/roles";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { Prisma } from "@/prisma/generated/client";

export function outletParam(req: Request, name = "outletSlug") {
  return parseInput(slugSchema, req.params[name], "Invalid resource slug");
}

export async function outletRead(req: Request, permission: Permission) {
  const outletSlug = outletParam(req);
  const actor = await staffRequest(req, permission);
  requireOutlet(actor, outletSlug);
  return { actor, outletSlug };
}

export function outletWrite<T extends Prisma.InputJsonObject>(
  req: Request, permissions: Permission | [Permission, ...Permission[]], operation: string, input: unknown,
  run: (tx: DatabaseTransaction, actor: StaffSession, outletSlug: string) => Promise<T>,
) {
  const outletSlug = outletParam(req);
  const key = parseInput(idempotencySchema, req.get("Idempotency-Key"), "A valid Idempotency-Key is required");
  const [permission, ...additional] = typeof permissions === "string" ? [permissions] as const : permissions;
  return staffMutation(req, permission, (tx, actor) => {
    requireOutlet(actor, outletSlug);
    for (const grant of additional) requirePermission(actor, grant);
    const scope = outletCommandScope(actor, outletSlug);
    return command(tx, scope, operation, key, typeof input === "function" ? input() : input, async () => {
      const feature = operationFeatures[operation];
      if (feature) await requireFeature(tx, actor.businessSlug, feature);
      return run(tx, actor, outletSlug);
    });
  });
}

export function outletCommandScope(actor: StaffSession, outletSlug: string) {
  return [actor.businessSlug, actor.userSlug, outletSlug].join(":");
}
