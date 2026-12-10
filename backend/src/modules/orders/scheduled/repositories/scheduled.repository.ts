import { prisma } from "@/infrastructure/database/client";

export function listScheduledOrders(outletSlug: string, recent: boolean) {
  return prisma.scheduled_orders.findMany({
    where: { outlet_slug: outletSlug, ...(recent ? {} : { status: { in: ["scheduled", "dispatched"] } }) },
    orderBy: recent ? [{ scheduled_at: "desc" }, { slug: "desc" }] : [{ scheduled_at: "asc" }, { slug: "asc" }],
    take: 100,
    include: {
      orders: {
        select: {
          number: true,
          status: true,
          invoices: { select: { slug: true }, take: 1 },
          bills: { select: { invoices: { select: { slug: true } } } },
        },
      },
    },
  });
}
