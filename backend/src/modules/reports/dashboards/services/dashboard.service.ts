import type { StaffSession } from "@/modules/auth/services/session.service";
import { readOperations, readSales } from "@/modules/reports/dashboards/repositories/dashboard.repository";

export type DateRange = "today" | "yesterday" | "7d";

export async function summarizeDashboard(actor: StaffSession, range: DateRange, requestedOutlet?: string) {
  const daysBackStart = range === "today" ? 0 : range === "yesterday" ? 1 : 6;
  const daysBackEnd = range === "yesterday" ? 1 : 0;
  const outletScope = requestedOutlet ? [requestedOutlet] : actor.outletSlugs;
  const now = new Date();

  const [operations, sales] = await Promise.all([
    readOperations(actor, outletScope, requestedOutlet),
    readSales(actor, outletScope, now, daysBackStart, daysBackEnd),
  ]);
  const { outlets, registers, openDrawers, openBills, ticketsByState, tables, pendingGuestOrders, scheduledOrders, lowStockItems, staffCount } = operations;
  const { outletSalesRows, discountRows, fiscalRows, channelRows, tenderRows, legacyCashRows, hourlyRows, topItemRows, openTicketRows, latestDrawerVarianceRows } = sales;

  const totalReceipts = outletSalesRows.reduce((sum, r) => sum + Number(r.receipts), 0);
  const totalSalesPaisa = outletSalesRows.reduce((sum, r) => sum + Number(r.sales), 0);
  const totalDiscountsPaisa = Number(discountRows[0]?.discounts ?? 0n);
  const totalVatPaisa = Number(fiscalRows[0]?.vat ?? 0n);
  const fiscalDocsCount = Number(fiscalRows[0]?.docs ?? 0n);

  // Tender breakdown
  const tenderBuckets = new Map<string, number>();
  for (const row of tenderRows) {
    const key = row.method.toLowerCase();
    tenderBuckets.set(key, (tenderBuckets.get(key) ?? 0) + Number(row.amount));
  }
  const legacyCash = Number(legacyCashRows[0]?.amount ?? 0n);
  if (legacyCash > 0) {
    tenderBuckets.set("cash", (tenderBuckets.get("cash") ?? 0) + legacyCash);
  }
  const tenderTotal = Array.from(tenderBuckets.values()).reduce((a, b) => a + b, 0);
  const tenders = Array.from(tenderBuckets.entries())
    .map(([method, amountPaisa]) => ({
      method,
      amountPaisa,
      sharePct: tenderTotal > 0 ? Math.round((amountPaisa / tenderTotal) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.amountPaisa - a.amountPaisa);
  const cashAmount = tenderBuckets.get("cash") ?? 0;
  const digitalSharePct =
    tenderTotal > 0 ? Math.round(((tenderTotal - cashAmount) / tenderTotal) * 1000) / 10 : 0;

  // Channel breakdown
  const channelMix = channelRows
    .map((row) => ({
      channel: row.channel,
      receipts: Number(row.receipts),
      salesPaisa: Number(row.sales),
      sharePct: totalSalesPaisa > 0 ? Math.round((Number(row.sales) / totalSalesPaisa) * 100) : 0,
    }))
    .sort((a, b) => b.salesPaisa - a.salesPaisa);

  const counterRow = channelMix.find((c) => c.channel === "counter");
  const dineInRow = channelMix.find((c) => c.channel === "dine_in");

  // Build the full daily distribution from outlet-local receipt timestamps.
  const hourMap = new Map(hourlyRows.map((h) => [h.hour, { orders: Number(h.orders), salesPaisa: Number(h.sales) }]));
  const hourlyDistribution = Array.from({ length: 24 }, (_, hour) => {
    const entry = hourMap.get(hour);
    return {
      hour,
      label: `${String(hour).padStart(2, "0")}h`,
      orders: entry?.orders ?? 0,
      salesPaisa: entry?.salesPaisa ?? 0,
    };
  });

  // Multi-outlet matrix
  const salesByOutlet = new Map(outletSalesRows.map((r) => [r.outlet_slug, r]));
  const openTicketsByOutlet = new Map(openTicketRows.map((r) => [r.outlet_slug, Number(r.open_tickets)]));
  const varianceByOutlet = new Map(latestDrawerVarianceRows.map((r) => [r.outlet_slug, Number(r.variance)]));

  const outletMatrix = outlets.map((o) => {
    const oSales = salesByOutlet.get(o.slug);
    const oTables = tables.filter((t) => t.outlet_slug === o.slug);
    const oOccupied = oTables.filter((t) => t.party_size > 0).length;
    const oRegisters = registers.filter((r) => r.outlet_slug === o.slug).length;
    const oOpenDrawers = openDrawers.filter((d) => d.registers.outlet_slug === o.slug).length;
    return {
      slug: o.slug,
      name: o.name,
      currency: o.currency,
      registerCount: oRegisters,
      openDrawers: oOpenDrawers,
      daySalesPaisa: Number(oSales?.sales ?? 0n),
      dayReceipts: Number(oSales?.receipts ?? 0n),
      totalTables: oTables.length,
      occupiedTables: oOccupied,
      occupancyPct: oTables.length > 0 ? Math.round((oOccupied / oTables.length) * 100) : 0,
      openTickets: openTicketsByOutlet.get(o.slug) ?? 0,
      drawerVariancePaisa: varianceByOutlet.get(o.slug) ?? 0,
    };
  });

  const ticketMap = Object.fromEntries(ticketsByState.map((t) => [t.state, t._count._all]));
  const lowStock = lowStockItems.filter((item) => item.quantity <= item.threshold);

  return {
    range,
    outlets,
    sales: {
      todayReceipts: totalReceipts,
      todaySalesPaisa: totalSalesPaisa,
    },
    executive: {
      netSalesPaisa: totalSalesPaisa,
      grossSalesPaisa: totalSalesPaisa + totalDiscountsPaisa,
      discountsPaisa: totalDiscountsPaisa,
      vatPaisa: totalVatPaisa,
      fiscalDocsCount,
      avgTicketPaisa: totalReceipts > 0 ? Math.round(totalSalesPaisa / totalReceipts) : 0,
      counterAvgPaisa: counterRow && counterRow.receipts > 0 ? Math.round(counterRow.salesPaisa / counterRow.receipts) : 0,
      dineInAvgPaisa: dineInRow && dineInRow.receipts > 0 ? Math.round(dineInRow.salesPaisa / dineInRow.receipts) : 0,
      digitalSharePct,
      tenders,
      outletMatrix,
      channelMix,
      hourlyDistribution,
      topItems: topItemRows.map((item) => ({
        name: item.name,
        quantity: Number(item.qty),
        revenuePaisa: Number(item.revenue),
      })),
    },
    cashier: {
      openDrawers: openDrawers.length,
      openBillsCount: openBills.length,
      openBillsTotalPaisa: openBills.reduce((sum, b) => sum + b.total_paisa, 0),
    },
    kitchen: {
      queued: ticketMap.queued ?? 0,
      preparing: ticketMap.preparing ?? 0,
      ready: ticketMap.ready ?? 0,
    },
    floor: {
      totalTables: tables.length,
      occupiedTables: tables.filter((t) => t.party_size > 0).length,
      pendingGuestOrders,
      tables: tables.slice(0, 12).map((t) => ({
        slug: t.slug,
        name: t.name,
        seats: t.seats,
        partySize: t.party_size,
        outletSlug: t.outlet_slug,
      })),
    },
    manager: {
      scheduledOrders,
      lowStockCount: lowStock.length,
      lowStockItems: lowStock.slice(0, 5),
    },
    owner: {
      outletCount: outlets.length,
      activeStaffCount: staffCount,
    },
  };
}
