import { prisma } from "@/infrastructure/database/client";
import type { StaffSession } from "@/modules/auth/services/session.service";

export async function readRoleDashboardSummary(actor: StaffSession, outletSlug?: string) {
  const now = new Date();
  const outlets = outletSlug ? [outletSlug] : actor.outletSlugs;
  const businessSlug = actor.businessSlug;

  const [
    stockItems,
    pendingPOs,
    openOrders,
    pendingDeliveries,
    customerCount,
    openDrawers,
  ] = await Promise.all([
    prisma.stock_items.findMany({
      where: { outlet_slug: { in: outlets }, resource_slugs: { archived_at: null } },
      select: { quantity: true, threshold: true },
    }),
    prisma.purchase_orders.count({
      where: { outlet_slug: { in: outlets }, status: { in: ["draft", "ordered", "partially_received"] } },
    }),
    prisma.orders.count({
      where: { outlet_slug: { in: outlets }, status: { in: ["open", "submitted", "preparing", "ready"] } },
    }),
    prisma.deliveries.count({
      where: { business_slug: businessSlug, status: { in: ["requested", "assigned", "accepted", "picked_up", "out_for_delivery"] } },
    }),
    prisma.customers.count({
      where: { business_slug: businessSlug },
    }),
    prisma.drawers.count({
      where: { status: { not: "closed" }, registers: { outlet_slug: { in: outlets } } },
    }),
  ]);

  const totalInventoryItems = stockItems.length;
  const lowStockCount = stockItems.filter((item) => item.quantity <= item.threshold).length;

  const alerts: { severity: "info" | "warning" | "danger"; title: string; description: string; route: string }[] = [];
  if (lowStockCount > 0) {
    alerts.push({
      severity: "warning",
      title: `${lowStockCount} low-stock item(s)`,
      description: "One or more inventory items are at or below threshold.",
      route: outlets[0] ? `/outlets/${outlets[0]}/inventory` : "/outlets",
    });
  }
  if (pendingPOs > 0) {
    alerts.push({
      severity: "info",
      title: `${pendingPOs} open purchase order(s)`,
      description: "Pending replenishment or partial goods receiving.",
      route: outlets[0] ? `/outlets/${outlets[0]}/purchasing` : "/outlets",
    });
  }

  return {
    scope: {
      roleSlug: actor.roleSlug,
      businessSlug,
      outletSlugs: outlets,
      currency: "NPR",
    },
    metrics: {
      totalInventoryItems,
      lowStockCount,
      pendingPurchaseOrders: pendingPOs,
      openOrders,
      pendingDeliveries,
      customerCount,
      openDrawers,
    },
    alerts,
    generatedAt: now.toISOString(),
  };
}
