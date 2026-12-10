import assert from "node:assert/strict";
import { test } from "node:test";
import { accessAt, quotaUsage, type Window } from "@/modules/subscriptions/entitlements/services/entitlements.policy";
import { canonicalPlanKey } from "@/modules/subscriptions/entitlements/services/entitlements.constants";

const end = new Date("2026-11-30T12:00:00.000Z");
const active: Window = { status: "active", trialEndsAt: null, periodEnd: end, graceEndsAt: null, graceDays: 2, cancelling: false };

test("entitlements use authoritative dates without waiting on a job", () => {
  assert.equal(accessAt(active, new Date(end.getTime() - 1)), "operational");
  assert.equal(accessAt(active, end), "grace");
  assert.equal(accessAt(active, new Date("2026-12-02T12:00:00.000Z")), "expired");
  assert.equal(accessAt({ ...active, cancelling: true }, end), "expired");
  assert.equal(accessAt({ ...active, status: "trialing", trialEndsAt: end }, end), "expired");
  assert.equal(accessAt({ ...active, status: "suspended" }, end), "suspended");
  assert.equal(accessAt({ ...active, status: "pending" }, end), "required");
  assert.equal(accessAt({ ...active, periodEnd: null }, end), "invalid");
});

test("only configured null quotas are unlimited and downgrade capacity stays bounded", () => {
  assert.equal(quotaUsage(7, null, true).unlimited, true);
  assert.equal(quotaUsage(7, null, true, false).canCreate, false);
  const downgraded = quotaUsage(5, 3, true);
  assert.equal(downgraded.overLimit, true);
  assert.equal(downgraded.remaining, 0);
  assert.equal(downgraded.excess, 2);
  assert.equal(downgraded.canCreate, false);
  assert.equal(canonicalPlanKey("maxOutlets"), "max_outlets");
  assert.equal(canonicalPlanKey("unknown"), undefined);
});
