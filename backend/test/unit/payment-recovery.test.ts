import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutClaimMs, paymentState, reviewReason } from "@/modules/payments/recovery/types/recovery.types";

const created = {
  status: "pending", checkout_state: null, review_reason: null, checkout_started_at: null, checkout_expires_at: null,
};

test("local checkout aging surfaces risk while terminal ledger states remain protected", () => {
  assert.equal(paymentState(created), "created");
  const now = Date.now();
  const starting = { ...created, checkout_state: "initiating", checkout_started_at: new Date(now) };
  assert.equal(reviewReason(starting, now + checkoutClaimMs - 1), null);
  assert.equal(reviewReason(starting, now + checkoutClaimMs), "INITIATION_INTERRUPTED");
  const expired = { ...created, checkout_state: "ready", checkout_expires_at: new Date(now - 1) };
  assert.equal(paymentState(expired), "requires_review");
  assert.equal(paymentState({ ...expired, status: "confirmed" }), "verified_success");
  assert.equal(paymentState({ ...expired, status: "failed" }), "verified_failed");
});
