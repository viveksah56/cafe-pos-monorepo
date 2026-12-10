import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";
import { note, paisa, version } from "@/shared/validation/pos.schemas";

const allocationVersion = { expectedVersion: version, amountPaisa: paisa.min(1) };
const reference = z.string().trim().min(1).max(100);
export const tenderInput = z.discriminatedUnion("method", [
  z.strictObject({ ...allocationVersion, method: z.literal("cash"), drawerSlug: slugSchema, receivedPaisa: paisa }),
  z.strictObject({ ...allocationVersion, method: z.literal("card_terminal"), reference }),
  z.strictObject({ ...allocationVersion, method: z.literal("bank_transfer"), reference }),
  z.strictObject({ ...allocationVersion, method: z.literal("esewa") }),
  z.strictObject({ ...allocationVersion, method: z.literal("khalti") }),
  z.strictObject({ ...allocationVersion, method: z.literal("fonepay") }),
  z.strictObject({ ...allocationVersion, method: z.literal("nepalpay") }),
  z.strictObject({ ...allocationVersion, method: z.literal("stripe") }),
]);

export const refundInput = z.strictObject({
  tenderSlug: slugSchema.optional(), drawerSlug: slugSchema.optional(),
  expectedDrawerVersion: version.optional(), amountPaisa: paisa.min(1), reason: note, reference: reference.optional(),
});
