import assert from "node:assert/strict";
import { test } from "node:test";
import { formatPlatformMinor, statusLabel, subscriptionActions } from "../src/features/subscriptions/types/subscription.types.ts";
import { parseApiResponse } from "../src/shared/api/response-parser.ts";

test("plan changes and renewals follow the current state", () => {
  assert.equal(subscriptionActions(undefined).canSelect, true);
  assert.equal(subscriptionActions("trialing").canBuy, true);
  assert.equal(subscriptionActions("active").canChange, true);
  assert.equal(subscriptionActions("past_due").canRenew, true);
  assert.equal(subscriptionActions("suspended").canBuy, false);
  assert.equal(statusLabel("past_due"), "past due");
});

test("billing history retains the ledger state and revenue formatting stays exact", () => {
  const result = parseApiResponse({
    data: [{ status: "open", receiptNumber: null }],
    status: { success: true, code: "SUCCESS", message: "OK" },
    meta: { requestId: "req-fixture", timestamp: "2026-11-30T00:00:00.000Z", pagination: { limit: 30, nextCursor: null } },
  });
  assert.deepEqual(result?.data, [{ status: "open", receiptNumber: null }]);
  assert.match(formatPlatformMinor("900719925474099301"), /\.01$/);
});
