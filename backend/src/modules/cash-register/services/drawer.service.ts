import { businessDate, isoDate } from "@/shared/date/business-date";
import { readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";
import type { z } from "zod";
import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { type StaffSession } from "@/modules/auth/services/session.service";
import type { drawers } from "@/prisma/generated/client";
import { maxPaisa } from "@/shared/validation/pos.schemas";
import { type closeInput } from "@/modules/cash-register/schema/register.schemas";

export async function cashExpected(db: DatabaseTransaction, drawer: drawers) {
  if (drawer.status === "closed" && drawer.expected_closed_paisa !== null) return Number(drawer.expected_closed_paisa);
  const [value] = await db.$queryRaw<{ total: bigint }[]>`
    SELECT
      (SELECT coalesce(sum(total_paisa), 0) FROM invoices WHERE drawer_slug = ${drawer.slug}) +
      (SELECT coalesce(sum(amount_paisa), 0) FROM drawer_movements WHERE drawer_slug = ${drawer.slug}) +
      (SELECT coalesce(sum(amount_paisa), 0) FROM billing_tenders WHERE drawer_slug = ${drawer.slug} AND status = 'confirmed') -
      (SELECT coalesce(sum(amount_paisa), 0) FROM billing_refunds WHERE drawer_slug = ${drawer.slug}) AS total
  `;
  return drawer.opening_paisa + Number(value?.total ?? 0n);
}

export async function drawerData(db: DatabaseTransaction, drawer: drawers) {
  return {
    slug: drawer.slug, registerSlug: drawer.register_slug, status: drawer.status, version: drawer.version,
    openingFloatPaisa: drawer.opening_paisa, expectedPaisa: await cashExpected(db, drawer),
    countedPaisa: drawer.counted_paisa,
    variancePaisa: drawer.variance_paisa === null ? null : Number(drawer.variance_paisa),
    closeReason: drawer.close_reason, businessDate: isoDate(drawer.business_date),
  };
}

export async function scopedDrawer(db: DatabaseTransaction, outletSlug: string, slug: string) {
  const drawer = await db.drawers.findFirst({
    where: { slug, registers: { outlet_slug: outletSlug, resource_slugs: { archived_at: null } } },
  });
  if (!drawer) throw new Problem(404, "DRAWER_NOT_FOUND", "Cash drawer not found");
  return drawer;
}

export async function openDrawer(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, registerSlug: string, opening: number) {
  const register = await db.registers.findFirst({
    where: { slug: registerSlug, outlet_slug: outletSlug, resource_slugs: { archived_at: null } },
    select: { slug: true },
  });
  if (!register) throw new Problem(404, "REGISTER_NOT_FOUND", "Register not found");
  const existing = await db.drawers.findFirst({ where: { register_slug: registerSlug, status: { not: "closed" } } });
  if (existing) throw new Problem(409, "DRAWER_ALREADY_ACTIVE", "This register already has an active drawer");
  const outlet = await readOutlet(db, outletSlug, actor.businessSlug);
  const slug = newSlug("drawer");
  await db.resource_slugs.create({ data: { slug, kind: "drawer" } });
  const drawer = await db.drawers.create({
    data: {
      slug, register_slug: registerSlug, opened_by: actor.userSlug,
      opening_paisa: opening, business_date: businessDate(outlet.time_zone),
    }
  });
  return drawerData(db, drawer);
}

export async function closeDrawer(db: DatabaseTransaction, actor: StaffSession, drawer: drawers, input: z.infer<typeof closeInput>) {
  if (drawer.status === "closed" || input.expectedVersion !== drawer.version) {
    throw new Problem(409, "DRAWER_CHANGED", "The drawer changed. Refresh the balance and count again.");
  }
  const approver = actor.permissions.includes("approval.decide");
  if (drawer.status === "review" && !approver) {
    throw new Problem(403, "DRAWER_APPROVAL_REQUIRED", "A supervisor must review this drawer");
  }
  const expected = await cashExpected(db, drawer);
  if (expected > maxPaisa) throw new Problem(409, "DRAWER_LIMIT", "The balance exceeds the supported cash limit");
  const variance = input.countedPaisa - expected;
  const reason = input.reason ?? drawer.close_reason;
  if (variance !== 0 && !reason) throw new Problem(400, "VARIANCE_REASON_REQUIRED", "Enter a reason for the cash difference");
  const status = variance !== 0 && !approver ? "review" : "closed";

  const closed = await db.drawers.update({
    where: { slug: drawer.slug },
    data: {
      status, version: { increment: 1 }, counted_paisa: input.countedPaisa, expected_closed_paisa: expected,
      variance_paisa: variance, close_reason: reason, closed_at: status === "closed" ? new Date() : null,
      closed_by: status === "closed" ? actor.userSlug : null,
    },
  });
  return drawerData(db, closed);
}
