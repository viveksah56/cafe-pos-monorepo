import type { Request } from "express";
import { prisma } from "../../../infrastructure/database/client.js";
import type { Prisma } from "@/prisma/generated/client";
import { Problem } from "@/error/index";
import { serializableTransaction } from "@/infrastructure/database/transactions";
import { newSlug } from "@/shared/resources/slug";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { requireOutlet } from "@/modules/access-control/services/auth-policy";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import { assertOfflineOperationAllowed } from "@/modules/synchronization/services/sync-policy";

export async function bootstrapSync(actor: StaffSession, outletSlug: string) {
  requireOutlet(actor, outletSlug);
  const products = await prisma.products.findMany({
    where: {
      outlet_slug: outletSlug,
      available: true,
      resource_slugs: { archived_at: null },
    },
    select: {
      slug: true,
      name: true,
      category: true,
      price_paisa: true,
      available: true,
    },
    orderBy: { name: "asc" },
    take: 500,
  });
  return {
    outletSlug,
    syncedAt: new Date().toISOString(),
    catalogCount: products.length,
    products: products.map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      basePricePaisa: p.price_paisa,
    })),
  };
}

export async function submitSyncOperations(
  actor: StaffSession,
  outletSlug: string,
  input: {
    deviceSlug: string;
    allowOfflineCashSale?: boolean;
    operations: {
      operationId: string;
      operationType: string;
      baseVersion?: number;
      expectedTotalPaisa?: number;
      actualTotalPaisa?: number;
      payload?: Record<string, unknown>;
    }[];
  },
  req?: Request,
) {
  requireOutlet(actor, outletSlug);
  const device = await prisma.devices.findFirst({
    where: { slug: input.deviceSlug, outlet_slug: outletSlug },
    select: { slug: true, revoked_at: true },
  });
  if (!device || device.revoked_at) {
    throw new Problem(403, "SYNC_DEVICE_REVOKED", "This device is revoked or inactive and cannot synchronize.");
  }

  const results: { operationId: string; syncStatus: string; conflictReason: string | null }[] = [];

  for (const op of input.operations) {
    assertOfflineOperationAllowed(op.operationType, { allowOfflineCashSale: input.allowOfflineCashSale });

    const existing = await prisma.sync_operations.findUnique({
      where: {
        outlet_slug_device_slug_operation_id: {
          outlet_slug: outletSlug,
          device_slug: input.deviceSlug,
          operation_id: op.operationId,
        },
      },
    });
    if (existing) {
      results.push({
        operationId: existing.operation_id,
        syncStatus: existing.status,
        conflictReason: existing.conflict_reason,
      });
      continue;
    }

    const priceChanged =
      op.expectedTotalPaisa !== undefined &&
      op.actualTotalPaisa !== undefined &&
      op.expectedTotalPaisa !== op.actualTotalPaisa;
    const status = priceChanged ? "conflict" : "applied";
    const conflictReason = priceChanged ? "PRICE_VERSION_CHANGED" : null;

    await serializableTransaction(async (tx) => {
      const created = await tx.sync_operations.create({
        data: {
          slug: newSlug("syncop"),
          business_slug: actor.businessSlug,
          outlet_slug: outletSlug,
          device_slug: input.deviceSlug,
          operation_id: op.operationId,
          operation_type: op.operationType,
          base_version: op.baseVersion ?? 0,
          payload_json: (op.payload ?? {}) as Prisma.InputJsonObject,
          status,
          conflict_reason: conflictReason,
          result_json: { acknowledgedAt: new Date().toISOString() },
        },
      });
      if (priceChanged) {
        await tx.sync_conflicts.create({
          data: {
            slug: newSlug("synccf"),
            business_slug: actor.businessSlug,
            outlet_slug: outletSlug,
            operation_slug: created.slug,
            reason: conflictReason!,
            status: "open",
          },
        });
      }
      await recordAudit(tx, {
        ...staffAuditActor(actor),
        outletSlug,
        deviceSlug: input.deviceSlug,
        action: priceChanged ? "sync.operation.conflict" : "sync.operation.applied",
        outcome: "success",
        targetKind: "sync_operation",
        targetSlug: created.slug,
        req,
      });
    });

    results.push({ operationId: op.operationId, syncStatus: status, conflictReason });
  }

  return { results };
}

export async function listSyncConflicts(actor: StaffSession, outletSlug: string) {
  requireOutlet(actor, outletSlug);
  const rows = await prisma.sync_conflicts.findMany({
    where: { business_slug: actor.businessSlug, outlet_slug: outletSlug },
    orderBy: { created_at: "desc" },
    take: 100,
  });
  return rows.map((row) => ({
    slug: row.slug,
    outletSlug: row.outlet_slug,
    operationSlug: row.operation_slug,
    reason: row.reason,
    status: row.status,
    resolutionNote: row.resolution_note,
    resolvedAt: row.resolved_at?.toISOString() ?? null,
    createdAt: row.created_at.toISOString(),
  }));
}

export async function resolveSyncConflict(
  actor: StaffSession,
  outletSlug: string,
  conflictSlug: string,
  input: { status: "resolved" | "discarded"; resolutionNote: string },
  req?: Request,
) {
  requireOutlet(actor, outletSlug);
  return serializableTransaction(async (tx) => {
    const existing = await tx.sync_conflicts.findFirst({
      where: { slug: conflictSlug, business_slug: actor.businessSlug, outlet_slug: outletSlug },
    });
    if (!existing) throw new Problem(404, "SYNC_CONFLICT_NOT_FOUND", "Sync conflict not found.");
    if (existing.status !== "open") {
      throw new Problem(409, "SYNC_CONFLICT_ALREADY_RESOLVED", "This sync conflict has already been resolved.");
    }
    const updated = await tx.sync_conflicts.update({
      where: { slug: existing.slug },
      data: {
        status: input.status,
        resolved_by_user_slug: actor.userSlug,
        resolution_note: input.resolutionNote,
        resolved_at: new Date(),
      },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      outletSlug,
      action: "sync.conflict.resolved",
      outcome: "success",
      targetKind: "sync_conflict",
      targetSlug: updated.slug,
      req,
    });
    return { slug: updated.slug, status: updated.status, resolvedAt: updated.resolved_at?.toISOString() ?? null };
  });
}
