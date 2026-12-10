import assert from "node:assert/strict";
import { test } from "node:test";
import { periodEnd, requireTransition } from "@/modules/subscriptions/services/subscriptions.status";
import { planVersionSchema } from "@/modules/subscriptions/schema/subscriptions.schemas";

test("subscription calendar supports month-end and leap-year anchors", () => {
  const january = new Date("2028-01-31T10:00:00.000Z");
  const february = periodEnd(january, "monthly");
  assert.equal(february.toISOString(), "2028-02-29T10:00:00.000Z");
  assert.equal(periodEnd(february, "monthly", 31).toISOString(), "2028-03-31T10:00:00.000Z");
  assert.equal(periodEnd(february, "yearly").toISOString(), "2029-02-28T10:00:00.000Z");
});

test("invalid lifecycle transitions and duplicate pricing intervals are rejected", () => {
  assert.throws(() => requireTransition("cancelled", "active"), /unavailable/);
  assert.doesNotThrow(() => requireTransition("active", "past_due"));
  assert.equal(planVersionSchema.safeParse({
    trialDays: 3, graceDays: 2, prices: [{ interval: "monthly", amountMinor: 1000 }, { interval: "monthly", amountMinor: 2000 }],
    features: [],
  }).success, false);
});
