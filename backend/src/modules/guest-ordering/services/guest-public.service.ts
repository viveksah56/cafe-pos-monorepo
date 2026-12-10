import { EntitlementError, requireFeature } from "@/modules/subscriptions/entitlements/services/entitlements.service";
import { prisma } from "../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { serializableTransaction, type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { command } from "@/infrastructure/database/idempotent-command";
import { issuedToken, tokenDigest } from "@/shared/security/tokens";
import { newSlug } from "@/shared/resources/slug";
import { menuWhere, productData, productSelect } from "@/modules/catalog/services/catalog.service";
import { priceItems } from "@/modules/orders/services/sales.service";
import type { z } from "zod";
import type { guestOrderInputSchema } from "@/modules/guest-ordering/schema/guest.schema";

const activeOutlet = {
  resource_slugs: { archived_at: null },
  businesses: { resource_slugs: { archived_at: null } },
};

async function liveVisit(db: DatabaseTransaction, hash: string) {
  const table = await db.dining_tables.findFirst({
    where: {
      menu_token_hash: hash,
      party_size: { gt: 0 },
      resource_slugs: { archived_at: null },
      outlets: activeOutlet,
    },
    select: { slug: true, name: true, outlet_slug: true, outlets: { select: { name: true, business_slug: true } } },
  });
  if (!table) throw new Problem(404, "GUEST_LINK_UNAVAILABLE", "Ask your server for the current table menu link.");
  try {
    await requireFeature(db, table.outlets.business_slug, "guest_ordering");
  } catch (error) {
    if (error instanceof EntitlementError) throw new Problem(404, "GUEST_LINK_UNAVAILABLE", "Ask your server for assistance.");
    throw error;
  }
  return table;
}

export async function loadGuestMenu(hash: string) {
  const table = await liveVisit(prisma, hash);
  const products = await prisma.products.findMany({
    where: { ...menuWhere(table.outlet_slug), available: true },
    orderBy: [{ category: "asc" }, { name: "asc" }, { slug: "asc" }],
    select: productSelect,
  });
  return { tableName: table.name, outletName: table.outlets.name, products: products.map(productData) };
}

export async function submitGuestOrder(hash: string, key: string, input: z.infer<typeof guestOrderInputSchema>) {
  const data = await serializableTransaction((db) => command(db, "guest:" + hash, "guest.submit", key, input, async () => {
    const table = await liveVisit(db, hash);
    const count = await db.guest_orders.count({ where: { table_slug: table.slug, visit_token_hash: hash, status: "submitted" } });
    if (count >= 5) throw new Problem(409, "GUEST_QUEUE_LIMIT", "Ask your server to review your pending orders.");
    const slug = newSlug("guest-order");
    const { total } = await priceItems(db, table.outlet_slug, slug, input.items);
    if (total !== input.expectedTotalPaisa) throw new Problem(409, "PRICE_CHANGED", "The menu price changed. Reload the menu and confirm the new price.");
    const trackingToken = issuedToken("guest-tracking", slug);
    await db.resource_slugs.create({ data: { slug, kind: "guest-order" } });
    await db.guest_orders.create({
      data: {
        slug,
        table_slug: table.slug,
        visit_token_hash: hash,
        tracking_token_hash: tokenDigest(trackingToken),
        items: input.items,
        total_paisa: total,
      },
    });
    return { slug, status: "submitted", totalPaisa: total };
  }));
  return { trackingToken: issuedToken("guest-tracking", data.slug), status: data.status, totalPaisa: data.totalPaisa };
}

export async function trackGuestOrder(hash: string) {
  const row = await prisma.guest_orders.findUnique({
    where: { tracking_token_hash: hash, dining_tables: { outlets: activeOutlet } },
    select: {
      status: true,
      total_paisa: true,
      created_at: true,
      orders: { select: { number: true, status: true, invoices: { select: { slug: true }, take: 1 }, bills: { select: { invoices: { select: { slug: true } } } } } },
    },
  });
  if (!row || row.created_at.getTime() < Date.now() - 7 * 86400_000) {
    throw new Problem(404, "TRACKING_UNAVAILABLE", "This order tracking link has expired or is unavailable.");
  }
  return {
    status: row.orders?.status ?? row.status,
    totalPaisa: row.total_paisa,
    orderNumber: row.orders?.number ?? null,
    paid: Boolean(row.orders && (row.orders.bills.length ? row.orders.bills.every((bill) => bill.invoices) : row.orders.invoices.length)),
  };
}
