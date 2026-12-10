import { prisma } from "@/infrastructure/database/client";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";

export const needsPayment = {
  OR: [{ bills: { some: { invoices: null } } }, { bills: { none: {} }, invoices: { none: {} } }],
};

export function findTable(db: DatabaseTransaction, outletSlug: string, slug: string) {
  return db.dining_tables.findFirst({ where: { slug, outlet_slug: outletSlug, resource_slugs: { archived_at: null } } });
}

export function listFloorTables(outletSlug: string, canReadBills: boolean) {
  return prisma.dining_tables.findMany({
    where: { outlet_slug: outletSlug, resource_slugs: { archived_at: null } },
    select: {
      slug: true,
      name: true,
      seats: true,
      party_size: true,
      version: true,
      orders: {
        where: { status: { in: ["accepted", "handed_over"] }, ...needsPayment, ...(canReadBills ? {} : { slug: { in: [] } }) },
        orderBy: { created_at: "asc" },
        select: {
          slug: true,
          number: true,
          total_paisa: true,
          status: true,
          bills: {
            select: {
              slug: true,
              total_paisa: true,
              invoices: { select: { slug: true } },
              billing_tenders: {
                where: { status: { in: ["confirmed", "pending"] } },
                select: { status: true, amount_paisa: true },
              },
            },
          },
          order_lines: { orderBy: { position: "asc" }, select: { name: true, quantity: true, variant: true, extra_names: true } },
        },
      },
    },
    orderBy: [{ name: "asc" }, { slug: "asc" }],
  });
}

export function listReservations(outletSlug: string) {
  return prisma.reservations.findMany({
    where: { dining_tables: { outlet_slug: outletSlug }, ends_at: { gt: new Date() }, status: "booked" },
    orderBy: [{ starts_at: "asc" }, { slug: "asc" }],
    take: 100,
  });
}
