import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { reservationInputSchema } from "@/modules/tables/schema/floor.schema";
import type { z } from "zod";

import { readTable } from "@/modules/tables/services/floor.service";

export async function bookReservation(db: DatabaseTransaction, outletSlug: string, input: z.infer<typeof reservationInputSchema>) {
  const table = await readTable(db, outletSlug, input.tableSlug);
  const starts = new Date(input.startsAt);
  const ends = new Date(input.endsAt);
  if (starts < new Date() || ends <= starts || input.partySize > table.seats) {
    throw new Problem(400, "INVALID_RESERVATION", "Choose a future time, a later end, and a table with enough seats.");
  }
  const overlap = await db.reservations.findFirst({
    where: { table_slug: table.slug, status: "booked", starts_at: { lt: ends }, ends_at: { gt: starts } },
  });
  if (overlap) throw new Problem(409, "RESERVATION_OVERLAP", "The table already has a reservation for this time.");
  const slug = newSlug("reservation");
  await db.resource_slugs.create({ data: { slug, kind: "reservation" } });
  return db.reservations.create({
    data: { slug, table_slug: table.slug, party_size: input.partySize, guest_name: input.guestName, starts_at: starts, ends_at: ends },
    select: { slug: true },
  });
}

export async function cancelReservation(db: DatabaseTransaction, outletSlug: string, slug: string) {
  const updated = await db.reservations.updateMany({ where: { slug, status: "booked", dining_tables: { outlet_slug: outletSlug } }, data: { status: "cancelled" } });
  if (!updated.count) throw new Problem(404, "RESERVATION_NOT_FOUND", "Active reservation not found.");
  return { slug };
}
