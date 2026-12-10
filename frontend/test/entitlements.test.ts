import assert from "node:assert/strict";
import { test } from "node:test";
import { isEntitlementCode, limitMessage, planAllows, type Entitlements } from "../src/features/subscriptions/types/entitlements.types.ts";

test("commercial feature visibility and quota labels follow the server summary", () => {
  const data: Entitlements = {
    access: "operational", managed: true, subscriptionStatus: "active", plan: { slug: "fixture", version: 1 },
    features: { pos: true, procurement: false },
    limits: { max_outlets: { used: 4, maximum: 3, remaining: 0, configured: true, unlimited: false, canCreate: false, overLimit: true, excess: 1 } },
  };
  assert.equal(planAllows(data, "pos"), true);
  assert.equal(planAllows(data, "procurement"), false);
  assert.equal(limitMessage(data.limits.max_outlets, "Outlets"), "1 over the outlets limit.");
  assert.equal(isEntitlementCode("PLAN_OUTLET_LIMIT_REACHED"), true);
  assert.equal(isEntitlementCode("PERMISSION_DENIED"), false);
});
