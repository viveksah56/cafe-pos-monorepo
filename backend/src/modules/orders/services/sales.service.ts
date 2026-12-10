import { checkedPaisa, minorUnits } from "@/shared/money/arithmetic";
import { readReceipt } from "@/modules/billing/receipts/services/receipts.service";
import type { z } from "zod";
import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { menuWhere, productSelect } from "@/modules/catalog/services/catalog.service";
import { maxPaisa } from "@/shared/validation/pos.schemas";
import { type saleInput, type saleItems } from "@/modules/orders/schema/sales.schemas";
import { businessDate, isoDate } from "@/shared/date/business-date";
import { cashExpected, scopedDrawer } from "@/modules/cash-register/services/drawer.service";
import { ensureOutletCanCharge, readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";

import { consumeIngredients } from "@/modules/inventory/services/stock.service";

async function nextNumber(db: DatabaseTransaction, outletSlug: string, date: Date) {
  const sequence = await db.outlet_sequences.upsert({
    where: { outlet_slug_business_date_kind: { outlet_slug: outletSlug, business_date: date, kind: "counter" } },
    create: { outlet_slug: outletSlug, business_date: date, kind: "counter", next_value: 2 },
    update: { next_value: { increment: 1 } },
    select: { next_value: true },
  });
  return String(sequence.next_value - 1).padStart(4, "0");
}

export async function priceItems(db: DatabaseTransaction, outletSlug: string, orderSlug: string, items: z.infer<typeof saleItems>) {
  await ensureOutletCanCharge(db, outletSlug);
  const products = await db.products.findMany({
    where: { ...menuWhere(outletSlug), available: true, slug: { in: items.map((item) => item.productSlug) } },
    select: productSelect,
  });
  const bySlug = new Map(products.map((product) => [product.slug, product]));
  let total = 0n;

  const lines = items.map((item, position) => {
    const product = bySlug.get(item.productSlug);
    if (!product) throw new Problem(409, "MENU_CHANGED", "An item is unavailable. Refresh the menu.");
    const variant = product.variants.find((option) => option.slug === item.variantSlug);
    const extras = product.modifiers.filter((option) => item.modifierOptionSlugs.includes(option.slug));
    if ((item.variantSlug && !variant) || extras.length !== item.modifierOptionSlugs.length) {
      throw new Problem(409, "MENU_CHANGED", "An option is unavailable. Refresh the menu.");
    }
    const exactUnit = minorUnits(variant?.price_paisa ?? product.price_paisa) +
      extras.reduce((sum, extra) => sum + minorUnits(extra.price_paisa), 0n);
    const unit = checkedPaisa(exactUnit);
    total += exactUnit * BigInt(item.quantity);
    if (total > BigInt(maxPaisa)) throw new Problem(400, "SALE_LIMIT", "The sale exceeds the supported cash limit");

    return {
      slug: newSlug("line"), order_slug: orderSlug, product_slug: product.slug, station_slug: product.station_slug,
      name: product.name, variant: variant?.name ?? null, extra_names: extras.map((option) => option.name),
      notes: item.notes ?? null, unit_paisa: unit, quantity: item.quantity, position,
    };
  });

  return { lines, total: checkedPaisa(total) };
}

export async function createOrder(
  db: DatabaseTransaction, actor: StaffSession, outletSlug: string, date: Date, input: z.infer<typeof saleItems>,
  expected: number, channel = "counter", tableSlug?: string,
) {
  const orderSlug = newSlug("order");
  const { lines, total } = await priceItems(db, outletSlug, orderSlug, input);
  if (total !== expected) throw new Problem(409, "PRICE_CHANGED", "The menu price changed. Remove the affected items and add them again.");
  const number = await nextNumber(db, outletSlug, date);
  const stations = [...new Set(lines.map((line) => line.station_slug))];
  const tickets = stations.map((station_slug) => ({ slug: newSlug("ticket"), order_slug: orderSlug, station_slug }));
  await db.resource_slugs.createMany({
    data: [
      { slug: orderSlug, kind: "order" },
      ...lines.map(({ slug }) => ({ slug, kind: "line" })),
      ...tickets.map(({ slug }) => ({ slug, kind: "ticket" })),
    ]
  });
  const order = await db.orders.create({
    data: {
      slug: orderSlug, outlet_slug: outletSlug, created_by: actor.userSlug, number, channel, table_slug: tableSlug,
      status: "accepted", business_date: date, total_paisa: total,
    }
  });
  await db.order_lines.createMany({ data: lines });
  await db.tickets.createMany({ data: tickets });
  await consumeIngredients(db, outletSlug, actor.userSlug, lines, tickets);
  return order;
}

export async function receiveCash(
  db: DatabaseTransaction, actor: StaffSession, order: { slug: string; outlet_slug: string; business_date: Date; number: string; total_paisa: number },
  drawerSlug: string, tendered: number, date: Date,
) {
  const outletSlug = order.outlet_slug;
  const drawer = await scopedDrawer(db, outletSlug, drawerSlug);
  if (drawer.status !== "open" || drawer.business_date.getTime() !== date.getTime()) {
    throw new Problem(409, "DRAWER_NOT_OPEN", "Open a cash drawer for today before taking payment");
  }
  if (tendered < order.total_paisa) throw new Problem(400, "INSUFFICIENT_TENDER", "Cash received is below the sale total");
  if (await cashExpected(db, drawer) + order.total_paisa > maxPaisa) {
    throw new Problem(409, "DRAWER_LIMIT", "Close this drawer before taking another sale");
  }
  const invoiceSlug = newSlug("invoice");
  const receiptNumber = `C-${outletSlug}-${isoDate(order.business_date).replaceAll("-", "")}-${order.number}`;
  await db.resource_slugs.create({ data: { slug: invoiceSlug, kind: "invoice" } });
  await db.invoices.create({
    data: {
      slug: invoiceSlug, order_slug: order.slug, drawer_slug: drawer.slug, number: receiptNumber,
      total_paisa: order.total_paisa, tendered_paisa: tendered, issued_by: actor.userSlug,
    }
  });
  await db.drawers.update({ where: { slug: drawer.slug }, data: { version: { increment: 1 } } });
  return readReceipt(db, outletSlug, invoiceSlug);
}

export async function checkout(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, input: z.infer<typeof saleInput>) {
  const outlet = await readOutlet(db, outletSlug, actor.businessSlug);
  const date = businessDate(outlet.time_zone);
  const order = await createOrder(db, actor, outletSlug, date, input.items, input.expectedTotalPaisa, input.channel);
  return receiveCash(db, actor, order, input.drawerSlug, input.tenderedPaisa, date);
}
