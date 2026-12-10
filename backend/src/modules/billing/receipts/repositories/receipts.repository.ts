import { prisma } from "@/infrastructure/database/client";

export function listReceiptHistory(outletSlug: string, q: string | undefined, after: string | undefined, limit: number) {
  return prisma.invoices.findMany({
    where: {
      orders: { outlet_slug: outletSlug },
      ...(q ? { number: { contains: q, mode: "insensitive" } } : {}),
    },
    ...(after ? { cursor: { slug: after }, skip: 1 } : {}),
    orderBy: [{ issued_at: "desc" }, { slug: "desc" }],
    take: limit + 1,
    select: {
      slug: true,
      number: true,
      issued_at: true,
      total_paisa: true,
      bill_slug: true,
      drawer_movements: { select: { amount_paisa: true } },
      billing_refunds: { where: { outlet_slug: outletSlug }, select: { amount_paisa: true } },
    },
  });
}
