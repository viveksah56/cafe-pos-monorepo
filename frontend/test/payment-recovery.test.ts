import assert from "node:assert/strict";
import { test } from "node:test";
import { canOpenPaymentCheckout, paymentReviewGuidance, paymentStatusLabels, readableReviewCode } from "../src/features/payments/types/payment-recovery.types.ts";

test("uncertain, opening and terminal attempts cannot reopen checkout", () => {
  for (const status of ["requires_review", "initiating", "verified_success", "verified_failed"] as const) {
    assert.equal(canOpenPaymentCheckout(status), false);
  }
  assert.equal(canOpenPaymentCheckout("created"), true);
  assert.equal(canOpenPaymentCheckout("pending"), true);
  assert.equal(paymentStatusLabels.requires_review, "Under review");
  assert.equal(readableReviewCode("PROVIDER_TIMEOUT"), "Provider timeout");
  assert.match(paymentReviewGuidance, /amount remains reserved/);
});
