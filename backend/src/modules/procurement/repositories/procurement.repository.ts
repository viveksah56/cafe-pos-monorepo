import { prisma } from "@/infrastructure/database/client";

export function listPurchaseOrders(outletSlug: string) {
  return prisma.purchase_orders.findMany({
    where: { outlet_slug: outletSlug },
    orderBy: [{ created_at: "desc" }, { slug: "desc" }],
    take: 100,
    select: {
      slug: true,
      status: true,
      version: true,
      note: true,
      created_at: true,
      suppliers: { select: { name: true } },
      purchase_lines: {
        select: {
          stock_slug: true,
          quantity: true,
          received_quantity: true,
          cost_paisa: true,
          stock_items: { select: { name: true, unit: true } },
        },
      },
    },
  });
}
