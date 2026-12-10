import { z } from "zod";
import { displayNameSchema, slugSchema } from "@/shared/validation/input";
import { note, paisa, version } from "@/shared/validation/pos.schemas";
import { saleItems } from "@/modules/orders/schema/sales.schemas";

const guests = z.number().int().min(1).max(50);

export const tableInputSchema = z.strictObject({ name: displayNameSchema, seats: guests });
export const seatInputSchema = z.strictObject({ expectedVersion: version, partySize: guests, reservationSlug: slugSchema.optional() });
export const closeTableSchema = z.strictObject({ expectedVersion: version });
export const moveTableSchema = z.strictObject({ expectedVersion: version, destinationSlug: slugSchema, destinationVersion: version });
export const reservationInputSchema = z.strictObject({
  tableSlug: slugSchema,
  guestName: displayNameSchema,
  partySize: guests,
  startsAt: z.iso.datetime({ offset: true }),
  endsAt: z.iso.datetime({ offset: true }),
});
export const tableOrderInputSchema = z.strictObject({
  expectedTableVersion: version,
  expectedTotalPaisa: paisa,
  items: saleItems,
});
export const voidOrderInputSchema = z.strictObject({ reason: note });
