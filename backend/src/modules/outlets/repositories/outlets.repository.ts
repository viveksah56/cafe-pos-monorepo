import { prisma } from "@/infrastructure/database/client";
import type { Permission } from "@/modules/access-control/services/roles";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { Prisma } from "@/prisma/generated/client";

const outletSelect = {
  slug: true,
  name: true,
  time_zone: true,
  currency: true,
  tax_enabled: true,
  tax_label: true,
  tax_rate_bps: true,
  tax_inclusive: true,
  tax_id: true,
  receipt_header: true,
  receipt_footer: true,
  receipt_show_tax_id: true,
} as const;

export type OutletRow = Prisma.outletsGetPayload<{ select: typeof outletSelect }>;

export function queryOutlets(session: StaffSession, after: string | undefined, limit: number) {
  return prisma.outlets.findMany({
    where: {
      business_slug: session.businessSlug,
      slug: { in: session.outletSlugs, gt: after },
      resource_slugs: { archived_at: null },
    },
    orderBy: { slug: "asc" },
    take: limit + 1,
    select: outletSelect,
  });
}

export function queryOutlet(businessSlug: string, outletSlug: string) {
  return prisma.outlets.findFirst({
    where: { slug: outletSlug, business_slug: businessSlug, resource_slugs: { archived_at: null } },
    select: outletSelect,
  });
}

export function readOutletStats(outletSlugs: string[], now: Date, grants: ReadonlySet<Permission>) {
  return Promise.all([
    grants.has("register.view") ? prisma.registers.groupBy({
      by: ["outlet_slug"],
      where: { outlet_slug: { in: outletSlugs }, resource_slugs: { archived_at: null } },
      _count: { _all: true },
    }) : [],
    grants.has("drawer.view") ? prisma.drawers.findMany({
      where: { status: { not: "closed" }, registers: { outlet_slug: { in: outletSlugs } } },
      select: { registers: { select: { outlet_slug: true } } },
    }) : [],
    grants.has("floor.view") ? prisma.dining_tables.findMany({
      where: { outlet_slug: { in: outletSlugs }, resource_slugs: { archived_at: null } },
      select: { outlet_slug: true, party_size: true },
    }) : [],
    grants.has("order.view") ? prisma.orders.groupBy({
      by: ["outlet_slug"],
      where: { outlet_slug: { in: outletSlugs }, status: "accepted" },
      _count: { _all: true },
    }) : [],
    grants.has("stock.view") ? prisma.stock_items.findMany({
      where: { outlet_slug: { in: outletSlugs }, resource_slugs: { archived_at: null } },
      select: { outlet_slug: true, quantity: true, threshold: true },
    }) : [],
    grants.has("outlet.settings.view") ? prisma.outlet_payment_gateways.findMany({
      where: { outlet_slug: { in: outletSlugs }, enabled: true },
      select: { outlet_slug: true, provider: true },
    }) : [],
    grants.has("reports.sales.read") ? prisma.$queryRaw<{ outlet_slug: string; receipts: bigint; sales: bigint }[]>`
      SELECT o.outlet_slug, count(*)::bigint AS receipts, coalesce(sum(i.total_paisa), 0)::bigint AS sales
      FROM invoices i
      JOIN orders o ON o.slug = i.order_slug
      JOIN outlets outl ON outl.slug = o.outlet_slug
      LEFT JOIN drawers d ON d.slug = i.drawer_slug
      WHERE o.outlet_slug = ANY(${outletSlugs}::text[])
        AND coalesce(i.outlet_date, d.business_date) = (${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date
      GROUP BY o.outlet_slug
    ` : [],
  ]);
}

export { outletSelect };
