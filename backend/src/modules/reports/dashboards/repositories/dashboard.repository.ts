import { prisma } from "@/infrastructure/database/client";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { stationWhere } from "@/modules/kitchen/services/prep.service";

export async function readOperations(actor: StaffSession, outletScope: string[], requestedOutlet?: string) {
  const grants = new Set(actor.permissions);
  const canReadDrawers = grants.has("drawer.view");
  const canReadTickets = grants.has("ticket.view") && grants.has("station.view");
  const canReadTables = grants.has("floor.view");
  const allowedStations = { OR: outletScope.map((slug) => stationWhere(actor, slug)) };
  const [
    outlets,
    registers,
    openDrawers,
    openBills,
    ticketsByState,
    tables,
    pendingGuestOrders,
    scheduledOrders,
    lowStockItems,
    staffCount,
  ] = await Promise.all([
    prisma.outlets.findMany({
      where: { business_slug: actor.businessSlug, slug: { in: outletScope }, resource_slugs: { archived_at: null } },
      select: { slug: true, name: true, currency: true, time_zone: true },
      orderBy: { name: "asc" },
    }),
    grants.has("register.view") ? prisma.registers.findMany({
      where: { outlet_slug: { in: outletScope }, resource_slugs: { archived_at: null } },
      select: { slug: true, outlet_slug: true },
    }) : [],
    canReadDrawers ? prisma.drawers.findMany({
      where: { status: { not: "closed" }, registers: { outlet_slug: { in: outletScope } } },
      select: {
        slug: true,
        status: true,
        opening_paisa: true,
        variance_paisa: true,
        registers: { select: { name: true, outlet_slug: true } },
      },
    }) : [],
    grants.has("bill.view") ? prisma.bills.findMany({
      where: { orders: { outlet_slug: { in: outletScope } }, invoices: null },
      select: { slug: true, total_paisa: true, orders: { select: { outlet_slug: true } } },
    }) : [],
    canReadTickets ? prisma.tickets.groupBy({
      by: ["state"],
      where: {
        orders: { outlet_slug: { in: outletScope } },
        state: { in: ["queued", "preparing", "ready"] },
        stations: allowedStations,
        resource_slugs: { archived_at: null },
      },
      _count: { _all: true },
    }) : [],
    canReadTables ? prisma.dining_tables.findMany({
      where: { outlet_slug: { in: outletScope }, resource_slugs: { archived_at: null } },
      select: { slug: true, name: true, seats: true, party_size: true, outlet_slug: true },
      orderBy: [{ name: "asc" }],
    }) : [],
    grants.has("order.accept") && canReadTables ? prisma.guest_orders.count({
      where: { status: "submitted", dining_tables: { outlet_slug: { in: outletScope } } },
    }) : 0,
    grants.has("order.view") ? prisma.scheduled_orders.count({
      where: { outlet_slug: { in: outletScope }, status: { in: ["scheduled", "dispatched"] } },
    }) : 0,
    grants.has("stock.view") ? prisma.stock_items.findMany({
      where: { outlet_slug: { in: outletScope }, resource_slugs: { archived_at: null } },
      select: { slug: true, name: true, quantity: true, threshold: true, unit: true, outlet_slug: true },
    }) : [],
    grants.has("staff.view") ? prisma.users.count({
      where: {
        business_slug: actor.businessSlug, active: true, removed_at: null,
        ...(actor.roleSlug === "role-owner" && !requestedOutlet
          ? {}
          : { outlet_memberships: { some: { outlet_slug: { in: outletScope } } } }),
      },
    }) : 0,
  ]);
  return { outlets, registers, openDrawers, openBills, ticketsByState, tables, pendingGuestOrders, scheduledOrders, lowStockItems, staffCount };
}

export async function readSales(
  actor: StaffSession,
  outletScope: string[],
  now: Date,
  daysBackStart: number,
  daysBackEnd: number,
) {
  const grants = new Set(actor.permissions);
  const canReadSales = grants.has("reports.sales.read");
  const canReadDrawers = grants.has("drawer.view");
  const canReadTickets = grants.has("ticket.view") && grants.has("station.view");
  const [
    outletSalesRows,
    discountRows,
    fiscalRows,
    channelRows,
    tenderRows,
    legacyCashRows,
    hourlyRows,
    topItemRows,
    openTicketRows,
    latestDrawerVarianceRows,
  ] = canReadSales && outletScope.length
      ? await Promise.all([
        prisma.$queryRaw<{ outlet_slug: string; receipts: bigint; sales: bigint }[]>`
          SELECT o.outlet_slug, count(*)::bigint AS receipts, coalesce(sum(i.total_paisa), 0)::bigint AS sales
          FROM invoices i
          JOIN orders o ON o.slug = i.order_slug
          JOIN outlets outl ON outl.slug = o.outlet_slug
          LEFT JOIN drawers d ON d.slug = i.drawer_slug
          WHERE o.outlet_slug = ANY(${outletScope}::text[])
            AND coalesce(i.outlet_date, d.business_date) BETWEEN ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackStart}::int)
                                                             AND ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackEnd}::int)
          GROUP BY o.outlet_slug
        `,
        prisma.$queryRaw<{ discounts: bigint }[]>`
          SELECT coalesce(sum(b.discount_paisa), 0)::bigint AS discounts
          FROM bills b
          JOIN invoices i ON i.bill_slug = b.slug
          JOIN orders o ON o.slug = i.order_slug
          JOIN outlets outl ON outl.slug = o.outlet_slug
          LEFT JOIN drawers d ON d.slug = i.drawer_slug
          WHERE o.outlet_slug = ANY(${outletScope}::text[])
            AND coalesce(i.outlet_date, d.business_date) BETWEEN ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackStart}::int)
                                                             AND ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackEnd}::int)
        `,
        grants.has("fiscal.view") ? prisma.$queryRaw<{ vat: bigint; docs: bigint }[]>`
          SELECT coalesce(sum(f.vat_paisa), 0)::bigint AS vat, count(*)::bigint AS docs
          FROM fiscal_documents f
          JOIN invoices i ON i.slug = f.invoice_slug
          JOIN orders o ON o.slug = i.order_slug
          JOIN outlets outl ON outl.slug = o.outlet_slug
          LEFT JOIN drawers d ON d.slug = i.drawer_slug
          WHERE o.outlet_slug = ANY(${outletScope}::text[])
            AND f.refund_slug IS NULL
            AND coalesce(i.outlet_date, d.business_date) BETWEEN ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackStart}::int)
                                                             AND ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackEnd}::int)
        ` : [],
        prisma.$queryRaw<{ channel: string; receipts: bigint; sales: bigint }[]>`
          SELECT o.channel, count(*)::bigint AS receipts, coalesce(sum(i.total_paisa), 0)::bigint AS sales
          FROM invoices i
          JOIN orders o ON o.slug = i.order_slug
          JOIN outlets outl ON outl.slug = o.outlet_slug
          LEFT JOIN drawers d ON d.slug = i.drawer_slug
          WHERE o.outlet_slug = ANY(${outletScope}::text[])
            AND coalesce(i.outlet_date, d.business_date) BETWEEN ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackStart}::int)
                                                             AND ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackEnd}::int)
          GROUP BY o.channel
        `,
        prisma.$queryRaw<{ method: string; amount: bigint }[]>`
          SELECT bt.method, coalesce(sum(bt.amount_paisa), 0)::bigint AS amount
          FROM billing_tenders bt
          JOIN outlets outl ON outl.slug = bt.outlet_slug
          WHERE bt.outlet_slug = ANY(${outletScope}::text[])
            AND bt.status = 'confirmed'
            AND bt.business_date BETWEEN ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackStart}::int)
                                     AND ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackEnd}::int)
          GROUP BY bt.method
        `,
        prisma.$queryRaw<{ amount: bigint }[]>`
          SELECT coalesce(sum(i.total_paisa), 0)::bigint AS amount
          FROM invoices i
          JOIN orders o ON o.slug = i.order_slug
          JOIN outlets outl ON outl.slug = o.outlet_slug
          LEFT JOIN drawers d ON d.slug = i.drawer_slug
          WHERE o.outlet_slug = ANY(${outletScope}::text[])
            AND i.bill_slug IS NULL
            AND coalesce(i.outlet_date, d.business_date) BETWEEN ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackStart}::int)
                                                             AND ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackEnd}::int)
        `,
        prisma.$queryRaw<{ hour: number; orders: bigint; sales: bigint }[]>`
          SELECT extract(hour from (i.issued_at AT TIME ZONE outl.time_zone))::int AS hour,
                 count(*)::bigint AS orders,
                 coalesce(sum(i.total_paisa), 0)::bigint AS sales
          FROM invoices i
          JOIN orders o ON o.slug = i.order_slug
          JOIN outlets outl ON outl.slug = o.outlet_slug
          LEFT JOIN drawers d ON d.slug = i.drawer_slug
          WHERE o.outlet_slug = ANY(${outletScope}::text[])
            AND coalesce(i.outlet_date, d.business_date) BETWEEN ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackStart}::int)
                                                             AND ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackEnd}::int)
          GROUP BY 1
          ORDER BY 1 ASC
        `,
        prisma.$queryRaw<{ name: string; qty: bigint; revenue: bigint }[]>`
          SELECT sale_line.name, sum(sale_line.quantity)::bigint AS qty,
                 sum(sale_line.quantity::bigint * sale_line.unit_paisa)::bigint AS revenue
          FROM invoices i
          JOIN orders o ON o.slug = i.order_slug
          JOIN LATERAL (
            SELECT ol.name, ol.quantity, ol.unit_paisa
            FROM order_lines ol WHERE i.bill_slug IS NULL AND ol.order_slug = o.slug
            UNION ALL
            SELECT ol.name, bi.quantity, ol.unit_paisa
            FROM bill_items bi JOIN order_lines ol ON ol.slug = bi.line_slug
            WHERE bi.bill_slug = i.bill_slug
          ) sale_line ON true
          JOIN outlets outl ON outl.slug = o.outlet_slug
          LEFT JOIN drawers d ON d.slug = i.drawer_slug
          WHERE o.outlet_slug = ANY(${outletScope}::text[])
            AND coalesce(i.outlet_date, d.business_date) BETWEEN ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackStart}::int)
                                                             AND ((${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date - ${daysBackEnd}::int)
          GROUP BY sale_line.name
          ORDER BY qty DESC, revenue DESC, sale_line.name ASC
          LIMIT 5
        `,
        canReadTickets ? prisma.$queryRaw<{ outlet_slug: string; open_tickets: bigint }[]>`
          SELECT o.outlet_slug, count(*)::bigint AS open_tickets
          FROM tickets t
          JOIN orders o ON o.slug = t.order_slug
          WHERE o.outlet_slug = ANY(${outletScope}::text[])
            AND t.state IN ('queued', 'preparing')
            AND (${["role-owner", "role-outlet-admin", "role-shift-manager"].includes(actor.roleSlug)} OR t.station_slug = ANY(${actor.stationSlugs}::text[]))
          GROUP BY o.outlet_slug
        ` : [],
        canReadDrawers ? prisma.$queryRaw<{ outlet_slug: string; variance: bigint }[]>`
          SELECT r.outlet_slug, coalesce(sum(d.variance_paisa), 0)::bigint AS variance
          FROM drawers d
          JOIN registers r ON r.slug = d.register_slug
          JOIN outlets outl ON outl.slug = r.outlet_slug
          WHERE r.outlet_slug = ANY(${outletScope}::text[])
            AND d.business_date = (${now.toISOString()}::timestamptz AT TIME ZONE outl.time_zone)::date
            AND d.variance_paisa IS NOT NULL
          GROUP BY r.outlet_slug
        ` : [],
      ])
      : [[], [], [], [], [], [], [], [], [], []];
  return { outletSalesRows, discountRows, fiscalRows, channelRows, tenderRows, legacyCashRows, hourlyRows, topItemRows, openTicketRows, latestDrawerVarianceRows };
}
