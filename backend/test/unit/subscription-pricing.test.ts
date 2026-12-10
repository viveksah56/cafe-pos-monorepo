import assert from "node:assert/strict";
import { test } from "node:test";
import { environmentSchema } from "@/config/environment.schema";
import { invoiceAmounts } from "@/modules/subscriptions/billing/services/subscription-pricing";

test("platform invoice policy is explicit and tax rounds once in paisa", () => {
  const base = { DATABASE_URL: "postgresql://localhost/fixture", PUBLIC_ORIGIN: "http://localhost:5173" };
  assert.equal(environmentSchema.parse(base).PLATFORM_SUBSCRIPTION_TAX_BPS, undefined);
  assert.equal(environmentSchema.safeParse({ ...base, PLATFORM_SUBSCRIPTION_POLICY_REF: "FIXTURE" }).success, false);
  assert.equal(environmentSchema.safeParse({ ...base, PLATFORM_SUBSCRIPTION_POLICY_REF: "FIXTURE", PLATFORM_SUBSCRIPTION_TAX_BPS: " " }).success, false);
  assert.deepEqual(invoiceAmounts(405, { reference: "FIXTURE", taxBasisPoints: 1000 }), {
    subtotalMinor: 405, taxMinor: 41, totalMinor: 446,
  });
  assert.throws(() => invoiceAmounts(2_147_483_647, { reference: "FIXTURE", taxBasisPoints: 1000 }), /exceeds/);
});
