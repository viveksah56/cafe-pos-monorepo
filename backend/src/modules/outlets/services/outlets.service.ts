import { assertQuotaAvailable } from "@/modules/subscriptions/entitlements/services/entitlements.service";
import { requireApprovedSaleTaxPolicy } from "@/modules/billing/taxes/services/tax-policy";
import { z } from "zod";
import { Problem } from "@/error/app.error";
import { newSlug } from "@/shared/resources/slug";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { RequestDeviceInfo } from "@/modules/devices/services/device-info";
import { provisionOutletDefaults } from "@/modules/outlets/services/outlet-provisioning.service";
import type { createOutletSchema, outletPageParamsSchema, updateOutletSchema } from "@/modules/outlets/schema/outlets.schema";
import { type OutletRow, outletSelect, queryOutlet, queryOutlets, readOutletStats } from "@/modules/outlets/repositories/outlets.repository";

const pageCursor = z.object({
  userSlug: z.string(),
  after: z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/),
});

function decodeCursor(raw: string | undefined, userSlug: string) {
  if (!raw) return undefined;
  try {
    const cursor = pageCursor.parse(JSON.parse(Buffer.from(raw, "base64url").toString("utf8")));
    if (cursor.userSlug === userSlug) return cursor.after;
  } catch {
    // Invalid inputs use the same response as a cursor from another account.
  }
  throw new Problem(400, "INVALID_CURSOR", "The outlet page cursor is invalid");
}

type OutletStats = {
  registers: number;
  openDrawers: number;
  tables: number;
  occupiedTables: number;
  activeOrders: number;
  todayReceipts: number;
  todaySalesPaisa: number;
  lowStockItems: number;
  enabledGateways: string[];
};

const emptyStats: OutletStats = {
  registers: 0,
  openDrawers: 0,
  tables: 0,
  occupiedTables: 0,
  activeOrders: 0,
  todayReceipts: 0,
  todaySalesPaisa: 0,
  lowStockItems: 0,
  enabledGateways: [],
};

async function loadOutletStats(outletSlugs: string[], now: Date, actor: StaffSession): Promise<Map<string, OutletStats>> {
  const map = new Map<string, OutletStats>();
  if (!outletSlugs.length) return map;

  const [registers, openDrawers, tables, activeOrders, stockItems, gateways, todayInvoices] =
    await readOutletStats(outletSlugs, now, new Set(actor.permissions));

  const ensure = (slug: string) => {
    let entry = map.get(slug);
    if (!entry) {
      entry = { ...emptyStats, enabledGateways: [] };
      map.set(slug, entry);
    }
    return entry;
  };

  for (const r of registers) ensure(r.outlet_slug).registers = r._count._all;
  for (const d of openDrawers) ensure(d.registers.outlet_slug).openDrawers += 1;
  for (const t of tables) {
    const s = ensure(t.outlet_slug);
    s.tables += 1;
    if (t.party_size > 0) s.occupiedTables += 1;
  }
  for (const o of activeOrders) ensure(o.outlet_slug).activeOrders = o._count._all;
  for (const item of stockItems) {
    if (item.quantity <= item.threshold) ensure(item.outlet_slug).lowStockItems += 1;
  }
  for (const g of gateways) ensure(g.outlet_slug).enabledGateways.push(g.provider);
  for (const inv of todayInvoices) {
    const s = ensure(inv.outlet_slug);
    s.todayReceipts = Number(inv.receipts);
    s.todaySalesPaisa = Number(inv.sales);
  }

  return map;
}

function outletData(outlet: OutletRow, now: Date, stats?: OutletStats) {
  return {
    slug: outlet.slug,
    name: outlet.name,
    timeZone: outlet.time_zone,
    currency: outlet.currency,
    businessDate: new Intl.DateTimeFormat("sv-SE", { timeZone: outlet.time_zone }).format(now),
    taxEnabled: outlet.tax_enabled,
    taxLabel: outlet.tax_label,
    taxRateBps: outlet.tax_rate_bps,
    taxInclusive: outlet.tax_inclusive,
    taxId: outlet.tax_id,
    receiptHeader: outlet.receipt_header,
    receiptFooter: outlet.receipt_footer,
    receiptShowTaxId: outlet.receipt_show_tax_id,
    ...(stats ? { stats } : {}),
  };
}

export async function listOutlets(session: StaffSession, page: z.infer<typeof outletPageParamsSchema>) {
  const after = decodeCursor(page.cursor, session.userSlug);
  const rows = await queryOutlets(session, after, page.limit);
  const items = rows.slice(0, page.limit);
  const now = new Date();
  const statsBySlug = page.compact ? undefined : await loadOutletStats(items.map((o) => o.slug), now, session);

  return {
    data: items.map((outlet) => outletData(outlet, now, statsBySlug ? (statsBySlug.get(outlet.slug) ?? emptyStats) : undefined)),
    meta: { pagination: {
      limit: page.limit,
      nextCursor: rows.length > items.length
        ? Buffer.from(JSON.stringify({ after: items.at(-1)?.slug, userSlug: session.userSlug })).toString("base64url")
        : null,
    } },
  };
}

export async function getOutlet(session: StaffSession, outletSlug: string, compact: boolean) {
  const outlet = await queryOutlet(session.businessSlug, outletSlug);
  if (!outlet) throw new Problem(404, "OUTLET_NOT_FOUND", "Outlet not found");

  const now = new Date();
  const stats = compact ? undefined
    : (await loadOutletStats([outlet.slug], now, session)).get(outlet.slug) ?? emptyStats;
  return outletData(outlet, now, stats);
}

export async function createOutlet(
  tx: DatabaseTransaction,
  actor: StaffSession,
  input: z.infer<typeof createOutletSchema>,
  device: RequestDeviceInfo,
) {
  requireApprovedSaleTaxPolicy(input.taxEnabled);
  await assertQuotaAvailable(tx, actor.businessSlug, "max_outlets");
  const outletSlug = newSlug("outlet");
  await tx.resource_slugs.create({ data: { slug: outletSlug, kind: "outlet" } });

  const created = await tx.outlets.create({
    data: {
      slug: outletSlug,
      business_slug: actor.businessSlug,
      name: input.name,
      time_zone: input.timeZone,
      currency: input.currency,
      tax_enabled: input.taxEnabled,
      tax_label: input.taxLabel,
      tax_rate_bps: input.taxRateBps,
      tax_inclusive: input.taxInclusive,
      tax_id: input.taxId ?? null,
      receipt_header: input.receiptHeader ?? null,
      receipt_footer: input.receiptFooter ?? null,
      receipt_show_tax_id: input.receiptShowTaxId,
    },
    select: outletSelect,
  });

  if (input.seedDefaults) {
    await assertQuotaAvailable(tx, actor.businessSlug, "max_registers");
    await provisionOutletDefaults(tx, outletSlug);
  }

  await recordAudit(tx, {
    ...staffAuditActor(actor),
    outletSlug,
    action: "outlet.created",
    requiredPermission: "outlet.create",
    outcome: "success",
    targetKind: "outlet",
    targetSlug: outletSlug,
    device,
    metadata: { name: input.name, currency: input.currency, timeZone: input.timeZone },
  });

  return outletData(created, new Date());
}

export async function updateOutlet(
  tx: DatabaseTransaction,
  actor: StaffSession,
  outletSlug: string,
  input: z.infer<typeof updateOutletSchema>,
  device: RequestDeviceInfo,
) {
  const existing = await tx.outlets.findFirst({
    where: { slug: outletSlug, business_slug: actor.businessSlug, resource_slugs: { archived_at: null } },
    select: { slug: true, currency: true, tax_enabled: true, tax_label: true, tax_rate_bps: true, tax_inclusive: true },
  });
  if (!existing) throw new Problem(404, "OUTLET_NOT_FOUND", "Outlet not found");

  requireApprovedSaleTaxPolicy(input.taxEnabled);
  const updated = await tx.outlets.update({
    where: { slug: outletSlug },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.timeZone !== undefined ? { time_zone: input.timeZone } : {}),
      ...(input.currency !== undefined ? { currency: input.currency } : {}),
      ...(input.taxEnabled !== undefined ? { tax_enabled: input.taxEnabled } : {}),
      ...(input.taxLabel !== undefined ? { tax_label: input.taxLabel } : {}),
      ...(input.taxRateBps !== undefined ? { tax_rate_bps: input.taxRateBps } : {}),
      ...(input.taxInclusive !== undefined ? { tax_inclusive: input.taxInclusive } : {}),
      ...(input.taxId !== undefined ? { tax_id: input.taxId } : {}),
      ...(input.receiptHeader !== undefined ? { receipt_header: input.receiptHeader } : {}),
      ...(input.receiptFooter !== undefined ? { receipt_footer: input.receiptFooter } : {}),
      ...(input.receiptShowTaxId !== undefined ? { receipt_show_tax_id: input.receiptShowTaxId } : {}),
    },
    select: outletSelect,
  });

  await recordAudit(tx, {
    ...staffAuditActor(actor),
    outletSlug,
    action: "outlet.updated",
    requiredPermission: "outlet.settings.manage",
    outcome: "success",
    targetKind: "outlet",
    targetSlug: outletSlug,
    device,
    metadata: {
      fields: Object.keys(input),
      ...(existing.tax_enabled !== updated.tax_enabled || existing.tax_rate_bps !== updated.tax_rate_bps ||
        existing.tax_label !== updated.tax_label || existing.tax_inclusive !== updated.tax_inclusive ? {
          previousTax: { enabled: existing.tax_enabled, rateBps: existing.tax_rate_bps, label: existing.tax_label, inclusive: existing.tax_inclusive },
          tax: { enabled: updated.tax_enabled, rateBps: updated.tax_rate_bps, label: updated.tax_label, inclusive: updated.tax_inclusive },
        } : {}),
      ...(existing.currency !== updated.currency
        ? { previousCurrency: existing.currency, currency: updated.currency } : {}),
    },
  });

  return outletData(updated, new Date());
}
