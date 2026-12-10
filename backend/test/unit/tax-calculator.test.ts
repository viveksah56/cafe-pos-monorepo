import assert from "node:assert/strict";
import { test } from "node:test";
import { allocatePaisa, maxPaisa } from "@/shared/money/arithmetic";
import { calculateTax, type TaxCalculationLine } from "@/modules/billing/taxes/services/tax-calculator";

const taxable: TaxCalculationLine = {
  slug: "line-coffee", quantity: 1, unitPaisa: 10000, modifierUnitPaisa: 0,
  discountPaisa: 0, category: "taxable", rateBps: 750,
};

test("illustrative exclusive and inclusive calculations reconcile in paisa", () => {
  const exclusive = calculateTax([taxable], { mode: "exclusive", rounding: "line_half_up" });
  assert.equal(exclusive.taxPaisa, 750);
  assert.equal(exclusive.taxablePaisa, 10000);
  assert.equal(exclusive.totalPaisa, 10750);
  const inclusive = calculateTax([{ ...taxable, unitPaisa: 10750 }], { mode: "inclusive", rounding: "line_half_up" });
  assert.equal(inclusive.taxPaisa, 750);
  assert.equal(inclusive.taxablePaisa, 10000);
  assert.equal(inclusive.totalPaisa, 10750);
});

test("mixed categories distinguish zero-rated from exempt and account for discounts and modifiers", () => {
  const input: TaxCalculationLine[] = [
    { ...taxable, quantity: 2, unitPaisa: 4500, modifierUnitPaisa: 1000, discountPaisa: 1000 },
    { ...taxable, slug: "line-exempt", unitPaisa: 500, category: "exempt", rateBps: 0 },
    { ...taxable, slug: "line-zero", unitPaisa: 250, category: "zero_rated", rateBps: 0 },
  ];
  const policy = { mode: "exclusive", rounding: "line_half_up" } as const;
  const totals = calculateTax(input, policy);
  assert.deepEqual(calculateTax(input, policy), totals);
  assert.equal(totals.exemptPaisa, 500);
  assert.equal(totals.zeroRatedPaisa, 250);
  assert.equal(totals.discountPaisa, 1000);
  assert.equal(totals.totalPaisa, totals.taxablePaisa + totals.exemptPaisa + totals.zeroRatedPaisa + totals.taxPaisa);
});

test("exact allocation and calculation reject invalid amounts and overflow", () => {
  assert.deepEqual(allocatePaisa(10000, [1, 1, 1]), [3334, 3333, 3333]);
  assert.deepEqual(allocatePaisa(maxPaisa, [maxPaisa, maxPaisa]), [1073741824, 1073741823]);
  const policy = { mode: "exclusive", rounding: "line_half_up" } as const;
  assert.equal(calculateTax([{ ...taxable, unitPaisa: 10, rateBps: 500 }], policy).taxPaisa, 1);
  for (const input of [
    { unitPaisa: -1 }, { unitPaisa: Number.NaN }, { unitPaisa: Infinity }, { unitPaisa: 0.01 },
    { unitPaisa: maxPaisa }, { quantity: 1.5 }, { rateBps: 10001 }, { discountPaisa: 10001 },
  ]) assert.throws(() => calculateTax([{ ...taxable, ...input }], policy));
  assert.throws(() => calculateTax([taxable, taxable], policy));
});
