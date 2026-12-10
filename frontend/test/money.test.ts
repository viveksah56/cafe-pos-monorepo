import assert from "node:assert/strict";
import { test } from "node:test";
import { money, saleCurrency } from "../src/lib/money.ts";

test("formats receipt and report amounts in the supported currency without conversion", () => {
  assert.equal(saleCurrency, "NPR");
  const expected = new Intl.NumberFormat("en-NP", { style: "currency", currency: "NPR" });
  assert.equal(money(9850), expected.format(98.5));
});
