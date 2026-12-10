import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { seedCounterFixtures } from "../../prisma/seeds/counter-fixtures.js";
import { requireDisposableDatabase } from "./disposable-database.js";

export const roles = {
  owner: "role-owner", cashier: "role-cashier", server: "role-server", manager: "role-shift-manager",
  barista: "role-kitchen", expeditor: "role-expeditor", stock: "role-stock-clerk", finance: "role-finance",
  admin: "role-platform-admin", remote: "role-owner", trial: "role-owner",
} as const;
export type FixtureRole = keyof typeof roles;

export const business = "business-web-cafe";
export const patan = "outlet-web-patan";
export const thamel = "outlet-web-thamel";
export const remote = "outlet-web-lalitpur";
export const trialBusiness = "business-web-trial";
export const trialOutlet = "outlet-web-kirtipur";
export const checkoutTestLimit = 8;

export async function startFixture(origin: string, password: string) {
  if (process.env.NODE_ENV === "production" || !password || password.length < 12) throw new Error("Use a generated test password.");
  Object.assign(process.env, {
    DATABASE_URL: requireDisposableDatabase(), PUBLIC_ORIGIN: origin, API_PUBLIC_ORIGIN: "", CORS_ALLOWED_ORIGINS: "",
    NODE_ENV: "test", TRUST_PROXY_HOPS: "0", TRUSTED_PROXY_IPS: "", COOKIE_SECURE: "false", COOKIE_SAME_SITE: "lax",
    AUTH_TOKEN_SECRET: randomBytes(32).toString("base64url"), PAYMENT_ENCRYPTION_KEY: randomBytes(32).toString("base64url"),
    ENABLE_MERCHANT_PAYMENTS: "true", ENABLE_LEGACY_API_V1: "false", SUBSCRIPTION_ENFORCEMENT: "managed",
    MAIL_PROVIDER: "disabled",
    RATE_LIMIT_GENERAL: "5000", RATE_LIMIT_CHECKOUT: String(checkoutTestLimit), RATE_LIMIT_LOGIN_IP: "100", RATE_LIMIT_LOGIN_ACCOUNT_IP: "50",
  });
  const { prisma } = await import("@/infrastructure/database/client");
  const { createApp } = await import("@/app");
  const { hashPassword } = await import("@/modules/auth/services/password");
  const { rolePresets } = await import("@/modules/access-control/services/roles");
  const { createPlan } = await import("@/modules/subscriptions/plans/services/plans.service");
  const { seedDefaultSaasPlans } = await import("@/modules/subscriptions/plans/services/seed-default-plans");
  const { sealCredential, credentialScope } = await import("@/modules/payments/credentials/credential.crypto");
  assert.equal(await prisma.businesses.count(), 0, "Fixture database must be empty.");
  const businesses = [
    { slug: business, name: "Browser Cafe" }, { slug: "business-web-remote", name: "Remote Cafe" },
    { slug: "business-web-platform", name: "Platform Operator" }, { slug: trialBusiness, name: "Trial Cafe" },
  ];
  const outlets = [
    { slug: patan, name: "Patan", business_slug: business }, { slug: thamel, name: "Thamel", business_slug: business },
    { slug: remote, name: "Lalitpur", business_slug: "business-web-remote" }, { slug: trialOutlet, name: "Kirtipur", business_slug: trialBusiness },
  ];
  const password_hash = await hashPassword(password);
  const users = (Object.entries(roles) as [FixtureRole, typeof roles[FixtureRole]][]).map(([alias, role_slug]) => ({
    slug: "user-demo-" + alias, email: alias + "@example.test", name: alias + " fixture", password_hash, role_slug,
    business_slug: alias === "admin" ? "business-web-platform" : alias === "remote" ? "business-web-remote" : alias === "trial" ? trialBusiness : business,
  }));
  await prisma.$transaction(async tx => {
    await tx.resource_slugs.createMany({ data: [
      ...businesses.map(({ slug }) => ({ slug, kind: "business" })),
      ...outlets.map(({ slug }) => ({ slug, kind: "outlet" })),
      ...users.map(({ slug }) => ({ slug, kind: "user" })),
      ...Object.keys(rolePresets).map(slug => ({ slug, kind: "role" })),
    ] });
    await tx.roles.createMany({ data: Object.entries(rolePresets).map(([slug, label]) => ({ slug, label })) });
    await tx.businesses.createMany({ data: businesses });
    await tx.outlets.createMany({ data: outlets });
    await tx.users.createMany({ data: users });
    await tx.outlet_memberships.createMany({ data: users.filter(user => user.role_slug !== "role-platform-admin").map(user => ({
      user_slug: user.slug, outlet_slug: user.business_slug === business ? patan : user.business_slug === trialBusiness ? trialOutlet : remote,
    })) });
    await seedCounterFixtures(tx, outlets);
    await seedDefaultSaasPlans(tx);
    const plan = await createPlan(tx, { slug: "web-fixture-plan", name: "Fixture plan", description: "Browser test only", active: true, displayOrder: 900,
      version: { trialDays: 7, graceDays: 3, prices: [{ interval: "monthly", amountMinor: 100 }],
        features: [...["max_outlets", "max_staff", "max_registers", "max_devices"].map(key => ({ key, enabled: true, limit: 1 })),
          { key: "pos", enabled: true, limit: null }] } });
    const price = await tx.subscription_plan_prices.findFirstOrThrow({ where: { version_slug: plan.versionSlug } });
    await tx.business_subscriptions.create({ data: { slug: "subscription-web-trial", business_slug: trialBusiness, price_slug: price.slug,
      status: "trialing", trial_used_at: new Date(), trial_ends_at: new Date(Date.now() - 10_000) } });
    for (const [provider, merchantId] of [["esewa", "EPAYTEST"], ["khalti", "fixture-khalti"]] as const) {
      await tx.outlet_payment_gateways.create({ data: {
        slug: "gateway-web-" + provider, outlet_slug: patan, provider, merchant_id: merchantId, enabled: true, mode: "sandbox",
        secret_key: sealCredential("unused-synthetic-key", credentialScope(patan, provider, "sandbox", merchantId)),
      } });
    }
  });

  // The adapters and business logic still run. No outbound provider request leaves the test server.
  const original = globalThis.fetch;
  let khaltiOutcome: "success" | "timeout" = "success";
  let esewaOutcome = "PENDING";
  let esewaOutcomeAmount: string | undefined;
  let khaltiLookup: "Completed" | "User canceled" = "User canceled";
  const khaltiAmounts = new Map<string, number>();
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    if (["127.0.0.1", "localhost"].includes(url.hostname)) return original(input, init);
    if (url.hostname === "rc.esewa.com.np" && url.pathname === "/api/epay/transaction/status/") {
      const total = url.searchParams.get("total_amount");
      const status = esewaOutcomeAmount === undefined || esewaOutcomeAmount === total ? esewaOutcome : "PENDING";
      return Response.json({ status, product_code: url.searchParams.get("product_code"),
        transaction_uuid: url.searchParams.get("transaction_uuid"), total_amount: total,
        ref_id: status === "COMPLETE" ? "web-" + url.searchParams.get("transaction_uuid") : null });
    }
    if (url.hostname === "dev.khalti.com" && url.pathname === "/api/v2/epayment/initiate/") {
      if (khaltiOutcome === "timeout") throw new DOMException("Fixture timeout", "TimeoutError");
      const body = JSON.parse(String(init?.body)) as { amount: number; purchase_order_id: string };
      const pidx = "web-" + body.purchase_order_id;
      khaltiAmounts.set(pidx, body.amount);
      return Response.json({ pidx, expires_in: 600, payment_url: "https://test-pay.khalti.com/?pidx=" + pidx });
    }
    if (url.hostname === "dev.khalti.com" && url.pathname === "/api/v2/epayment/lookup/") {
      const { pidx } = JSON.parse(String(init?.body)) as { pidx: string };
      const completed = khaltiLookup === "Completed";
      return Response.json({ pidx, status: khaltiLookup, total_amount: khaltiAmounts.get(pidx),
        transaction_id: completed ? "settlement-" + pidx : null }, { status: completed ? 200 : 400 });
    }
    throw new Error("Network access is disabled for the fixture API.");
  };
  const app = createApp();
  return { app, prisma, restoreFetch: () => { globalThis.fetch = original; },
    setKhalti: (outcome: typeof khaltiOutcome) => { khaltiOutcome = outcome; },
    setEsewa: (outcome: string, amount?: string) => { esewaOutcome = outcome; esewaOutcomeAmount = amount; },
    setKhaltiLookup: (outcome: typeof khaltiLookup) => { khaltiLookup = outcome; } };
}
