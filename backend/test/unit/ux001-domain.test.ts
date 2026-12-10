import assert from "node:assert/strict";
import { test } from "node:test";
import { assertOfflineOperationAllowed } from "@/modules/synchronization/services/sync-policy";
import { calculateEarnedPoints, calculateRedemptionDiscountPaisa } from "@/modules/loyalty/services/loyalty.service";
import { assertValidDeliveryTransition } from "@/modules/delivery/services/delivery.service";

test("sync policy allows draft orders and rejects online-only operations offline", () => {
  assert.doesNotThrow(() => assertOfflineOperationAllowed("create_draft_order"));
  assert.throws(() => assertOfflineOperationAllowed("digital_payment"), /OFFLINE_OPERATION_NOT_ALLOWED|not permitted/i);
  assert.throws(() => assertOfflineOperationAllowed("cash_sale"), /OFFLINE_OPERATION_NOT_ALLOWED|not permitted/i);
  assert.doesNotThrow(() => assertOfflineOperationAllowed("cash_sale", { allowOfflineCashSale: true }));
});

test("loyalty calculation uses exact integer arithmetic", () => {
  assert.equal(calculateEarnedPoints({ eligibleAmountPaisa: 25500, earnPoints: 1, earnPerAmountPaisa: 10000 }), 2);
  assert.equal(calculateRedemptionDiscountPaisa({ requestedPoints: 250, redeemPoints: 100, rewardAmountPaisa: 10000 }), 20000);
});

test("delivery state machine enforces valid transitions", () => {
  assert.doesNotThrow(() => assertValidDeliveryTransition("REQUESTED", "ASSIGNED"));
  assert.doesNotThrow(() => assertValidDeliveryTransition("OUT_FOR_DELIVERY", "DELIVERED"));
  assert.throws(() => assertValidDeliveryTransition("REQUESTED", "DELIVERED"), /Cannot transition/i);
  assert.throws(() => assertValidDeliveryTransition("DELIVERED", "CANCELLED"), /Cannot transition/i);
});
