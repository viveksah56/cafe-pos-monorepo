import assert from "node:assert/strict";
import { test } from "node:test";
import { fonepayAdapter } from "@/modules/payments/gateways/fonepay/fonepay.adapter";
import { nepalpayAdapter } from "@/modules/payments/gateways/nepalpay/nepalpay.adapter";
import { getGatewayAdapter, supportedGatewayProviders } from "@/modules/payments/gateways/gateway.registry";
import type { GatewayAttempt, GatewayConfig } from "@/modules/payments/gateways/gateway.types";

const sampleAttempt: GatewayAttempt = {
  slug: "tnd-qr-1",
  outlet_slug: "outlet-patan",
  amount_paisa: 125000,
  provider_profile: null,
};

const sampleConfig = (provider: "fonepay" | "nepalpay"): GatewayConfig => ({
  provider,
  outletSlug: "outlet-patan",
  mode: "sandbox",
  merchantId: "UNQUALIFIED_TEST",
  secretKey: "unused",
  fingerprint: "fp-test",
});

test("unqualified Fonepay and NEPALPAY adapters remain disabled in registry and fail closed", async () => {
  const supported = supportedGatewayProviders();
  assert.ok(!supported.includes("fonepay"));
  assert.ok(!supported.includes("nepalpay"));
  assert.throws(() => getGatewayAdapter("fonepay"), /not registered/i);
  assert.throws(() => getGatewayAdapter("nepalpay"), /not registered/i);

  assert.equal(fonepayAdapter.capabilities?.dynamicQr, true);
  assert.equal(nepalpayAdapter.capabilities?.dynamicQr, true);
  assert.throws(() => fonepayAdapter.createCheckoutPayload(sampleAttempt, sampleConfig("fonepay")), /GATEWAY_NOT_QUALIFIED|authorized/i);
  assert.throws(() => nepalpayAdapter.createCheckoutPayload(sampleAttempt, sampleConfig("nepalpay")), /GATEWAY_NOT_QUALIFIED|authorized/i);
  await assert.rejects(() => fonepayAdapter.verifyPayment(sampleAttempt, sampleConfig("fonepay")), /GATEWAY_NOT_QUALIFIED|authorized/i);
  await assert.rejects(() => nepalpayAdapter.verifyPayment(sampleAttempt, sampleConfig("nepalpay")), /GATEWAY_NOT_QUALIFIED|authorized/i);
});
