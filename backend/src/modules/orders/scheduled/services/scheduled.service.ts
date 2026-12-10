import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { parseInput } from "@/shared/validation/input";
import { requirePermission } from "@/modules/access-control/services/auth-policy";
import { saleItems } from "@/modules/orders/schema/sales.schemas";
import { businessDate } from "@/shared/date/business-date";
import { readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";
import { createOrder, priceItems } from "@/modules/orders/services/sales.service";
import { resolveHeldOrder } from "@/modules/orders/holds/services/holds.service";
import { scheduleActionSchema, scheduleInputSchema } from "@/modules/orders/scheduled/schema/scheduled.schema";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { z } from "zod";

export async function scheduleOrder(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, input: z.infer<typeof scheduleInputSchema>) {
  const date = new Date(input.scheduledAt);
  if (date.getTime() <= Date.now()) throw new Problem(400, "SCHEDULE_PAST", "Choose a future service time.");
  const slug = newSlug("scheduled-order");
  const { total } = await priceItems(db, outletSlug, slug, input.items);
  if (total !== input.expectedTotalPaisa) throw new Problem(409, "PRICE_CHANGED", "Refresh the menu and confirm the current price.");
  if (input.heldOrderSlug) {
    requirePermission(actor, "order.edit");
    await resolveHeldOrder(db, { slug: input.heldOrderSlug, outletSlug, ownerSlug: actor.userSlug });
  }
  await db.resource_slugs.create({ data: { slug, kind: "scheduled-order" } });
  await db.scheduled_orders.create({
    data: {
      slug,
      outlet_slug: outletSlug,
      created_by: actor.userSlug,
      channel: input.channel,
      customer_name: input.customerName,
      contact: input.contact,
      address: input.address,
      scheduled_at: date,
      items: input.items,
      expected_total_paisa: total,
    },
  });
  return { slug };
}

export async function advanceScheduledOrder(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, slug: string, input: z.infer<typeof scheduleActionSchema>) {
  const step = {
    dispatch: { from: "scheduled", to: "dispatched" },
    cancel: { from: "scheduled", to: "cancelled" },
    complete: { from: "dispatched", to: "completed" },
  }[input.action];
  const row = await db.scheduled_orders.findFirst({
    where: { slug, outlet_slug: outletSlug },
    include: {
      orders: {
        select: {
          status: true,
          invoices: { select: { slug: true }, take: 1 },
          bills: { select: { invoices: { select: { slug: true } } } },
        },
      },
    },
  });
  if (!row) throw new Problem(404, "SCHEDULE_NOT_FOUND", "Scheduled order not found.");
  if (row.status !== step.from || row.version !== input.expectedVersion) {
    throw new Problem(409, "SCHEDULE_CHANGED", "Refresh the current fulfillment state.");
  }
  let orderSlug: string | undefined;
  if (input.action === "dispatch") {
    const date = businessDate((await readOutlet(db, outletSlug, actor.businessSlug)).time_zone);
    const order = await createOrder(db, actor, outletSlug, date, parseInput(saleItems, row.items), row.expected_total_paisa, row.channel);
    orderSlug = order.slug;
  }
  if (input.action === "complete") {
    const order = row.orders;
    const paid = order && (order.bills.length ? order.bills.every((bill) => bill.invoices) : order.invoices.length > 0);
    if (!paid || order?.status !== "handed_over") {
      throw new Problem(409, "SCHEDULE_OPEN", "Finish preparation and issue the receipts before completing fulfillment.");
    }
  }
  return db.scheduled_orders.update({
    where: { slug },
    data: { order_slug: orderSlug, status: step.to, version: { increment: 1 } },
    select: { slug: true, status: true },
  });
}
