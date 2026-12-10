import assert from "node:assert/strict";
import { test } from "node:test";
import type { GatewayAttempt, GatewayConfig } from "@/modules/payments/gateways/gateway.types";

process.env.DATABASE_URL = "postgresql://localhost/cafe_pos_unit_fixture";
process.env.PUBLIC_ORIGIN = "https://cafe.example.test";

const { esewaAdapter } = await import("@/modules/payments/gateways/esewa/esewa.adapter");
const { khaltiAdapter } = await import("@/modules/payments/gateways/khalti/khalti.adapter");
const { assertMerchantGatewayMode } = await import("@/modules/payments/gateways/gateway.registry");

const attempt: GatewayAttempt = {
  slug: "tender-qualification", outlet_slug: "outlet-qualification", amount_paisa: 12005,
  provider_profile: "fixture-profile", reference: "fixture-pidx",
};
const config: GatewayConfig = {
  provider: "khalti", mode: "sandbox", outletSlug: attempt.outlet_slug,
  merchantId: "FIXTURE", secretKey: "fixture-merchant-secret", fingerprint: "fixture-profile",
};
const esewa = { ...config, provider: "esewa" } as const;
const khaltiLookup = { pidx: attempt.reference, total_amount: attempt.amount_paisa, transaction_id: "fixture-txn", refunded: false };
const esewaLookup = {
  product_code: esewa.merchantId, transaction_uuid: attempt.slug, total_amount: "120.05", ref_id: "fixture-esewa-ref",
};
const stub = (body: unknown, status = 200) => (async () => Response.json(body, { status })) as typeof fetch;
const unreachable = (async () => { assert.fail("Provider must not be contacted"); }) as typeof fetch;

test("production only accepts individually qualified live gateway modes", () => {
  const policy = { NODE_ENV: "production", PUBLIC_ORIGIN: "https://example.test", QUALIFIED_LIVE_PAYMENT_PROVIDERS: ["khalti"] } as const;
  const approved = { ...policy, QUALIFIED_LIVE_PAYMENT_PROVIDERS: [...policy.QUALIFIED_LIVE_PAYMENT_PROVIDERS] };
  assert.doesNotThrow(() => assertMerchantGatewayMode("khalti", "live", "merchant-k", approved));
  assert.throws(() => assertMerchantGatewayMode("khalti", "sandbox", "merchant-k", approved), { code: "GATEWAY_UNAVAILABLE" });
  assert.throws(() => assertMerchantGatewayMode("esewa", "live", "merchant-e", approved), { code: "GATEWAY_UNAVAILABLE" });
  assert.throws(() => assertMerchantGatewayMode("esewa", "live", "EPAYTEST", {
    ...approved, QUALIFIED_LIVE_PAYMENT_PROVIDERS: ["esewa"],
  }), { code: "GATEWAY_UNAVAILABLE" });
});

test("Khalti sends the reserved amount in paisa to its sandbox and preserves pidx and expiry", async () => {
  const expiry = new Date(Date.now() + 60_000).toISOString();
  const fetcher: typeof fetch = async (input, init) => {
    assert.equal(String(input), "https://dev.khalti.com/api/v2/epayment/initiate/");
    assert.equal(init?.method, "POST");
    assert.equal(init?.redirect, "error");
    assert.equal(new Headers(init?.headers).get("authorization"), "Key " + config.secretKey);
    const { amount, purchase_order_id, return_url } = JSON.parse(String(init?.body));
    assert.equal(amount, 12005);
    assert.equal(purchase_order_id, attempt.slug);
    assert.equal(return_url, "https://cafe.example.test/payment-return");
    return Response.json({ pidx: attempt.reference, expires_at: expiry, payment_url: "https://test-pay.khalti.com/?pidx=fixture-pidx" });
  };
  const checkout = await khaltiAdapter.createCheckoutPayload(attempt, config, fetcher);
  assert.deepEqual(checkout, { kind: "redirect", url: "https://test-pay.khalti.com/?pidx=fixture-pidx", reference: attempt.reference, expiresAt: expiry });
  await assert.rejects(khaltiAdapter.createCheckoutPayload({ ...attempt, amount_paisa: 999 }, config, unreachable), { code: "KHALTI_AMOUNT_TOO_LOW" });
});

test("Khalti refuses invalid credentials, missing expiry, mismatched links, and timeout", async () => {
  const payload = { pidx: attempt.reference, expires_in: 600, payment_url: "https://test-pay.khalti.com" };
  for (const url of ["https://pay.khalti.com", "https://test-pay.khalti.com:444", "https://test-pay.khalti.com/?pidx=other", "https://not-khalti.test/"]) {
    await assert.rejects(khaltiAdapter.createCheckoutPayload(attempt, config, stub({ ...payload, payment_url: url })), { code: "KHALTI_UNAVAILABLE" });
  }
  await assert.rejects(khaltiAdapter.createCheckoutPayload(attempt, config, stub({ ...payload, expires_in: undefined })), { code: "KHALTI_UNAVAILABLE" });
  await assert.rejects(khaltiAdapter.createCheckoutPayload(attempt, config, stub({ detail: "Invalid token." }, 401)), { code: "KHALTI_UNAVAILABLE" });
  await assert.rejects(khaltiAdapter.createCheckoutPayload(attempt, config, async () => {
    throw new DOMException("Fixture timeout", "TimeoutError");
  }), { code: "PAYMENT_PROVIDER_TIMEOUT" });
});

test("Khalti lookup requires matching pidx, amount and an unrefunded completion with a transaction ID", async () => {
  const lookup = (extra: object, status = 200) => khaltiAdapter.verifyPayment(attempt, config, stub({ ...khaltiLookup, status: "Completed", ...extra }, status));
  assert.equal((await lookup({})).status, "COMPLETE");
  assert.equal((await lookup({ status: "Pending" })).status, "PENDING");
  assert.equal((await lookup({ status: "User canceled", transaction_id: null }, 400)).status, "CANCELED");
  assert.equal((await lookup({ status: "Expired", transaction_id: null }, 400)).status, "CANCELED");
  assert.equal((await lookup({ status: "Partially Refunded" })).status, "PENDING");
  await assert.rejects(lookup({ pidx: "other" }), { code: "KHALTI_STATUS_MISMATCH" });
  await assert.rejects(lookup({ total_amount: 12004 }), { code: "KHALTI_STATUS_MISMATCH" });
  await assert.rejects(lookup({ transaction_id: null }), { code: "KHALTI_LOOKUP_FAILED" });
  await assert.rejects(lookup({ refunded: true }), { code: "KHALTI_LOOKUP_FAILED" });
  await assert.rejects(lookup({}, 400), { code: "KHALTI_LOOKUP_FAILED" });
  await assert.rejects(khaltiAdapter.verifyPayment({ ...attempt, reference: null }, config, unreachable), { code: "KHALTI_PIDX_REQUIRED" });
});

test("eSewa uses the documented HMAC field order and verifies the saved merchant, UUID and amount", async () => {
  const checkout = await esewaAdapter.createCheckoutPayload(attempt, esewa);
  assert.ok(checkout.kind === "form");
  assert.equal(checkout.action, "https://rc-epay.esewa.com.np/api/epay/main/v2/form");
  assert.equal(checkout.fields.total_amount, "120.05");
  assert.equal(checkout.fields.signed_field_names, "total_amount,transaction_uuid,product_code");
  assert.equal(checkout.fields.signature, "j/4sT2fjISAyFhfIectfThkG5Z3jYEHdvf0Sp3kGn/M=");
  const verify = (extra: object, httpStatus = 200) => esewaAdapter.verifyPayment(attempt, esewa, stub({ ...esewaLookup, status: "COMPLETE", ...extra }, httpStatus));
  assert.deepEqual(await verify({}), { status: "COMPLETE", providerStatus: "COMPLETE", reference: "fixture-esewa-ref" });
  for (const status of ["NOT_FOUND", "PENDING", "AMBIGUOUS", "FULL_REFUND", "PARTIAL_REFUND"]) {
    assert.equal((await verify({ status })).status, "PENDING");
  }
  assert.equal((await verify({ status: "CANCELED" })).status, "CANCELED");
  await assert.rejects(verify({ total_amount: "120.050" }), { code: "ESEWA_STATUS_MISMATCH" });
  await assert.rejects(verify({ product_code: "other" }), { code: "ESEWA_STATUS_MISMATCH" });
  await assert.rejects(verify({ transaction_uuid: "other" }), { code: "ESEWA_STATUS_MISMATCH" });
  await assert.rejects(verify({ ref_id: null }), { code: "ESEWA_LOOKUP_FAILED" });
  await assert.rejects(verify({}, 403), { code: "ESEWA_LOOKUP_FAILED" });
});
