import { prisma } from "@/infrastructure/database/client";

export function readBillableOrder(outletSlug: string, orderSlug: string) {
  return prisma.orders.findFirst({
    where: { outlet_slug: outletSlug, slug: orderSlug },
    select: {
      slug: true,
      number: true,
      total_paisa: true,
      status: true,
      bills: { select: { slug: true }, orderBy: { position: "asc" } },
      invoices: { where: { bill_slug: null }, select: { slug: true }, take: 1 },
      order_lines: {
        select: { slug: true, name: true, unit_paisa: true, quantity: true, variant: true, extra_names: true },
        orderBy: { position: "asc" },
      },
    },
  });
}
