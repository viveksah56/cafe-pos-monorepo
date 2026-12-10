import { z } from "zod";
import { Problem } from "@/error/app.error";

export const saleCurrency = "NPR";

export const currencySchema = z.string().trim().toUpperCase()
  .pipe(z.literal(saleCurrency, { error: "Cafe POS supports Nepalese rupees (NPR) only." }));

export function requireSaleCurrency(currency: string) {
  if (currency !== saleCurrency) {
    throw new Problem(409, "OUTLET_CURRENCY_REVIEW_REQUIRED", "Ask an outlet manager to review the currency setting before taking new sales or payments.");
  }
}
