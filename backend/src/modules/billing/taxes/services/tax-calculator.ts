import { Problem } from "@/error/app.error";
import { checkedPaisa, minorUnits } from "@/shared/money/arithmetic";

type Category = "taxable" | "exempt" | "zero_rated";

export type TaxCalculationLine = {
  slug: string;
  quantity: number;
  unitPaisa: number;
  modifierUnitPaisa: number;
  discountPaisa: number;
  category: Category;
  rateBps: number;
};

type LinePolicy = {
  mode: "inclusive" | "exclusive";
  rounding: "line_half_up";
};

function amountAfterDiscount(line: TaxCalculationLine) {
  if (!Number.isSafeInteger(line.quantity) || line.quantity < 1) {
    throw new Problem(400, "INVALID_TAX_QUANTITY", "Use a positive whole-line quantity.");
  }
  const unit = minorUnits(line.unitPaisa) + minorUnits(line.modifierUnitPaisa);
  const gross = unit * BigInt(line.quantity);
  const discount = minorUnits(line.discountPaisa);
  checkedPaisa(gross);
  if (discount > gross) throw new Problem(400, "INVALID_TAX_DISCOUNT", "The discount exceeds the line amount.");
  return gross - discount;
}

// Explicit per-line policy for mathematical verification. This is not an outlet policy selector.
export function calculateTax(lines: readonly TaxCalculationLine[], policy: LinePolicy) {
  if (policy.rounding !== "line_half_up" || !["inclusive", "exclusive"].includes(policy.mode)) {
    throw new Problem(409, "TAX_CONFIGURATION_INVALID", "The calculation policy is unsupported.");
  }
  const seen = new Set<string>();
  const results = lines.map(line => {
    if (!line.slug || seen.has(line.slug)) throw new Problem(400, "INVALID_TAX_LINE", "Each line requires a distinct reference.");
    seen.add(line.slug);
    if (!["taxable", "exempt", "zero_rated"].includes(line.category) || !Number.isSafeInteger(line.rateBps) ||
      line.rateBps < 0 || line.rateBps > 10000 || (line.category !== "taxable" && line.rateBps !== 0)) {
      throw new Problem(400, "TAX_CONFIGURATION_INVALID", "The line tax category or rate is invalid.");
    }
    const amount = amountAfterDiscount(line);
    const rate = BigInt(line.rateBps);
    const denominator = policy.mode === "inclusive" ? 10000n + rate : 10000n;
    const tax = (amount * rate + denominator / 2n) / denominator;
    const net = policy.mode === "inclusive" ? amount - tax : amount;
    return {
      slug: line.slug,
      category: line.category,
      rateBps: line.rateBps,
      discountPaisa: line.discountPaisa,
      taxablePaisa: line.category === "taxable" ? checkedPaisa(net) : 0,
      exemptPaisa: line.category === "exempt" ? checkedPaisa(net) : 0,
      zeroRatedPaisa: line.category === "zero_rated" ? checkedPaisa(net) : 0,
      taxPaisa: checkedPaisa(tax),
      totalPaisa: checkedPaisa(net + tax),
    };
  });
  const sum = (key: "discountPaisa" | "taxablePaisa" | "exemptPaisa" | "zeroRatedPaisa" | "taxPaisa" | "totalPaisa") =>
    checkedPaisa(results.reduce((total, line) => total + BigInt(line[key]), 0n));
  return {
    lines: results,
    discountPaisa: sum("discountPaisa"),
    taxablePaisa: sum("taxablePaisa"),
    exemptPaisa: sum("exemptPaisa"),
    zeroRatedPaisa: sum("zeroRatedPaisa"),
    taxPaisa: sum("taxPaisa"),
    totalPaisa: sum("totalPaisa"),
  };
}
