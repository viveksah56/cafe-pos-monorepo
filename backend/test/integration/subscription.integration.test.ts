import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { readEnvelope } from "../response-fixture.js";
import type { PlatformPaymentEvidence } from "@/modules/subscriptions/billing/services/subscription-payment.service";

const url = new URL(process.env.AUTH_TEST_DATABASE_URL ?? "postgresql://invalid/invalid");
if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || !/^\/cafe_pos_auth_test(?:_\d+)?$/.test(url.pathname)) {
  throw new Error("A migrated disposable local PostgreSQL database is required.");
}
const origin = "http://127.0.0.1:5173";
Object.assign(process.env, {
  NODE_ENV: "test", DATABASE_URL: url.href, PUBLIC_ORIGIN: origin,
  AUTH_TOKEN_SECRET: randomBytes(32).toString("base64url"),
  PLATFORM_SUBSCRIPTION_POLICY_REF: "FIXTURE-ONLY", PLATFORM_SUBSCRIPTION_TAX_BPS: "1250",
});
const { createApp } = await import("@/app");
const { prisma } = await import("@/infrastructure/database/client");
const { hashPassword } = await import("@/modules/auth/services/password");
const { serializableTransaction } = await import("@/infrastructure/database/transactions");
const { claimPlatformPayment, applyPlatformVerification, recordPlatformCheckout } = await import("@/modules/subscriptions/billing/services/subscription-payment.service");
const { invoiceAmounts, invoicePolicy } = await import("@/modules/subscriptions/billing/services/subscription-policy");
const { runSubscriptionLifecycle } = await import("@/modules/subscriptions/jobs/subscription-lifecycle.job");

type Actor = { cookie: string; csrf: string; businessSlug: string; outletSlugs: string[] };
type Price = { slug: string; amountMinor: number; interval: string };
type Plan = { versions: { version: number; prices: Price[] }[] };
type Subscription = { slug: string; price: Price; subscriptionStatus: string; currentPeriodEnd: string; graceEndsAt: string; trialEndsAt: string };
type Invoice = { slug: string; totalMinor: number; receiptNumber: string | null };
const password = "SubscriptionFixturePassword42!";
const provider = "fixture-provider";
const scope = "fixture-platform-merchant";

test("subscriptions preserve tenant scope, financial history and replay-safe terms", async t => {
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await prisma.$disconnect();
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const api = "http://127.0.0.1:" + address.port + "/api/v2";
  let sequence = 0;

  async function call<T>(path: string, status: number, actor?: Actor, body?: unknown, key?: string, method = body ? "POST" : "GET") {
    const headers = new Headers({ Origin: origin });
    if (actor) {
      headers.set("Cookie", actor.cookie);
      headers.set("X-CSRF-Token", actor.csrf);
    }
    if (body !== undefined) {
      headers.set("Content-Type", "application/json");
      headers.set("Idempotency-Key", key ?? "subscription-fixture-" + ++sequence);
    }
    const response = await fetch(api + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const result = await readEnvelope<T>(response);
    assert.equal(response.status, status, path + " " + result.code);
    return { ...result, response };
  }
  async function register(name: string, subscription?: { priceSlug: string; startTrial: boolean }) {
    const signup = await call<Omit<Actor, "cookie" | "csrf"> & { csrfToken: string }>("/auth/register", 201, undefined, {
      businessName: name, outletName: "Main Cafe", ownerName: "Owner", email: name.toLowerCase() + "@example.test",
      password, subscription,
    });
    return { ...signup.data, csrf: signup.data.csrfToken, cookie: signup.response.headers.get("set-cookie")!.split(";")[0]! };
  }
  async function signIn(email: string): Promise<Actor> {
    const login = await call<Omit<Actor, "cookie" | "csrf"> & { csrfToken: string }>("/auth/login", 200, undefined, { identifier: email, password });
    return { ...login.data, csrf: login.data.csrfToken, cookie: login.response.headers.get("set-cookie")!.split(";")[0]! };
  }
  const path = (actor: Actor) => "/businesses/" + actor.businessSlug + "/subscription";
  const current = async (actor: Actor) => (await call<{ subscription: Subscription | null; checkoutAvailable: boolean }>(path(actor), 200, actor)).data;
  const planPath = "/platform/subscription-plans";
  const terms = {
    trialDays: 5, graceDays: 3,
    prices: [{ interval: "monthly", amountMinor: 12000 }, { interval: "yearly", amountMinor: 120000 }],
    features: [{ key: "maxOutlets", enabled: true, limit: 2 }, { key: "reports", enabled: false, limit: null }],
  };

  await register("Operator");
  const platformBusiness = await prisma.users.findUniqueOrThrow({ where: { email: "operator@example.test" } });
  const passwordHash = await hashPassword(password);
  await prisma.resource_slugs.create({ data: { slug: "user-subscription-platform", kind: "user" } });
  await prisma.users.create({ data: {
    slug: "user-subscription-platform", email: "platform@example.test", name: "Platform",
    password_hash: passwordHash, business_slug: platformBusiness.business_slug, role_slug: "role-platform-admin",
  } });
  const platform = await signIn("platform@example.test");
  const legacy = await register("Existing");
  assert.equal((await current(legacy)).subscription, null);
  const plan = { slug: "professional", name: "Professional", description: "Fixture catalog", active: true, version: terms };
  await call(planPath, 403, legacy, plan);
  await call(planPath, 201, platform, plan, "create-plan");
  await call(planPath, 201, platform, plan, "create-plan");
  assert.equal(await prisma.subscription_plan_versions.count(), 1);
  const first = (await call<Plan>("/subscription-plans/professional", 200)).data.versions[0]!;
  const monthly = first.prices.find(price => price.interval === "monthly")!;
  const adminInput = { ...terms, prices: [{ interval: "monthly", amountMinor: 22000 }, { interval: "yearly", amountMinor: 240000 }] };
  const alice = await register("Alice", { priceSlug: monthly.slug, startTrial: true });
  const original = (await current(alice)).subscription!;
  assert.equal(original.subscriptionStatus, "trialing");
  assert.ok(original.trialEndsAt);
  assert.equal((await call(path(alice) + "/trial", 409, alice, { priceSlug: monthly.slug })).code, "TRIAL_ALREADY_USED");
  await call(path(alice), 404, legacy);
  await call(path(alice) + "/invoices", 404, legacy);
  await call(path(alice) + "/payments", 404, legacy);

  const platformTrialPlan = "/platform/subscriptions/" + original.slug;
  assert.equal((await call<Subscription>(platformTrialPlan + "/suspend", 200, platform, {})).data.subscriptionStatus, "suspended");
  assert.equal((await call<Subscription>(platformTrialPlan + "/reactivate", 200, platform, {})).data.subscriptionStatus, "trialing");

  const versions = await Promise.all([
    call<{ version: number }>(planPath + "/professional/versions", 201, platform, adminInput),
    call<{ version: number }>(planPath + "/professional/versions", 201, platform, adminInput),
  ]);
  assert.deepEqual(versions.map(version => version.data.version).sort(), [2, 3]);
  const latest = (await call<Plan>("/subscription-plans/professional", 200)).data.versions[0]!;
  const annual = latest.prices.find(price => price.interval === "yearly")!;
  assert.notEqual(annual.slug, first.prices.find(price => price.interval === "yearly")?.slug);
  assert.equal((await current(alice)).subscription!.price.amountMinor, monthly.amountMinor);
  await assert.rejects(prisma.subscription_plan_prices.update({ where: { slug: monthly.slug }, data: { amount_minor: 1 } }), /Published subscription history/);
  await call(path(legacy) + "/trial", 409, legacy, { priceSlug: monthly.slug });
  const bob = await register("Bob");
  await prisma.resource_slugs.create({ data: { slug: "user-subscription-cashier", kind: "user" } });
  await prisma.users.create({ data: {
    slug: "user-subscription-cashier", email: "subcashier@example.test", name: "Cashier",
    password_hash: passwordHash, business_slug: alice.businessSlug, role_slug: "role-cashier",
  } });
  const cashier = await signIn("subcashier@example.test");
  assert.equal((await call(path(alice), 403, cashier)).code, "SUBSCRIPTION_ACCESS_DENIED");

  const invoiceResult = (await call<{ invoice: Invoice; checkoutAvailable: boolean }>(path(alice) + "/checkout", 200, alice, { priceSlug: monthly.slug })).data;
  const invoice = invoiceResult.invoice;
  assert.equal(invoice.totalMinor, invoiceAmounts(monthly.amountMinor, invoicePolicy()!).totalMinor);
  assert.equal(invoiceResult.checkoutAvailable, false);
  assert.equal((await call(path(alice) + "/invoices/" + invoice.slug + "/checkout", 503, alice, {})).code, "PLATFORM_BILLING_UNAVAILABLE");
  await call(path(bob) + "/invoices/" + invoice.slug + "/checkout", 404, bob, {});
  const reissue = await call<{ invoice: Invoice }>(path(alice) + "/checkout", 200, alice, { priceSlug: monthly.slug });
  assert.equal(reissue.data.invoice.slug, invoice.slug);
  await assert.rejects(prisma.subscription_invoices.update({ where: { slug: invoice.slug }, data: { total_minor: 1 } }), /invoice values cannot be changed/);
  assert.equal(await prisma.subscription_payments.count(), 0);

  const claim = (actor: Actor, item: Invoice, key: string) =>
    serializableTransaction(db => claimPlatformPayment(db, actor.businessSlug, item.slug, provider, scope, key));
  const prove = (attemptSlug: string, item: Invoice, ref: string, outcome: "complete" | "failed" = "complete", at = new Date()) => ({
    provider, merchantScope: scope, attemptSlug, merchantReference: attemptSlug, providerReference: ref,
    amountMinor: item.totalMinor, currency: "NPR", outcome, paidAt: at,
  });
  const apply = (proof: PlatformPaymentEvidence) =>
    serializableTransaction(db => applyPlatformVerification(db, proof, proof.paidAt));

  const firstClaim = await claim(alice, invoice, "first-attempt");
  assert.equal((await claim(alice, invoice, "first-attempt")).initiated, false);
  await assert.rejects(claim(alice, invoice, "duplicate-invoice-attempt"), /Verify the existing platform payment/);
  await serializableTransaction(db => recordPlatformCheckout(db, alice.businessSlug, firstClaim.attempt.slug, { reason: "PROVIDER_TIMEOUT" }));
  assert.equal((await prisma.subscription_payments.findUniqueOrThrow({ where: { slug: firstClaim.attempt.slug } })).status, "requires_review");
  assert.equal((await claim(alice, invoice, "first-attempt")).initiated, false);
  assert.equal((await current(alice)).subscription!.subscriptionStatus, "trialing");
  assert.equal((await apply(prove(firstClaim.attempt.slug, invoice, "DECLINED", "failed"))).state, "failed");
  const { attempt } = await claim(alice, invoice, "second-attempt");
  await serializableTransaction(db => recordPlatformCheckout(db, alice.businessSlug, attempt.slug, { reference: "CHECKOUT-REF-1" }));
  const proof = { ...prove(attempt.slug, invoice, "SETTLEMENT-1"), checkoutReference: "CHECKOUT-REF-1" };
  await assert.rejects(apply({ ...proof, checkoutReference: "OTHER-CHECKOUT" }), /does not match/);
  await assert.rejects(apply({ ...proof, amountMinor: proof.amountMinor + 1 }), /does not match/);
  await assert.rejects(apply({ ...proof, merchantScope: "unrelated-merchant" }), /does not match/);
  await assert.rejects(apply({ ...proof, currency: "USD" }), /does not match/);
  const results = await Promise.all([apply(proof), apply(proof)]);
  assert.equal(results[0]!.receiptNumber, results[1]!.receiptNumber);
  const paid = (await current(alice)).subscription!;
  assert.equal(paid.subscriptionStatus, "active");
  assert.equal(paid.price.slug, monthly.slug);
  assert.equal(await prisma.subscription_events.count({ where: { event_type: "activated", subscription_slug: paid.slug } }), 1);
  const payments = (await call<{ status: string }[]>(path(alice) + "/payments", 200, alice)).data;
  assert.deepEqual(payments.map(item => item.status).sort(), ["confirmed", "failed"]);

  await call(path(alice) + "/change-plan", 200, alice, { priceSlug: annual.slug });
  const renewal = (await call<{ invoice: Invoice }>(path(alice) + "/renew", 200, alice, {})).data.invoice;
  const renewalAttempt = await claim(alice, renewal, "prepaid-renewal");
  const beforeBoundary = (await current(alice)).subscription!;
  await apply(prove(renewalAttempt.attempt.slug, renewal, "SETTLEMENT-2"));
  assert.equal((await current(alice)).subscription!.price.slug, monthly.slug);
  await call(path(alice) + "/cancel", 409, alice, {});
  const boundary = new Date(beforeBoundary.currentPeriodEnd);
  const ticks = await Promise.all([runSubscriptionLifecycle(boundary, invoicePolicy()), runSubscriptionLifecycle(boundary, invoicePolicy())]);
  assert.ok(ticks.every(result => result.failed === 0));
  const annualPaid = (await current(alice)).subscription!;
  assert.equal(annualPaid.price.slug, annual.slug);
  assert.equal(annualPaid.price.interval, "yearly");
  assert.equal(await prisma.subscription_events.count({ where: { event_type: "renewed", subscription_slug: paid.slug } }), 1);
  await call(path(alice) + "/cancel", 200, alice, {});
  await runSubscriptionLifecycle(new Date(annualPaid.currentPeriodEnd), invoicePolicy());
  assert.equal((await current(alice)).subscription!.subscriptionStatus, "cancelled");

  const bobTrial = (await call<Subscription>(path(bob) + "/trial", 201, bob, { priceSlug: annual.slug })).data;
  await runSubscriptionLifecycle(new Date(bobTrial.trialEndsAt), invoicePolicy());
  assert.equal((await current(bob)).subscription!.subscriptionStatus, "expired");
  const revived = (await call<{ invoice: Invoice }>(path(bob) + "/checkout", 200, bob, { priceSlug: annual.slug })).data.invoice;
  const bobAttempt = await claim(bob, revived, "expired-convert");
  await assert.rejects(apply(prove(bobAttempt.attempt.slug, revived, "SETTLEMENT-1")), /already recorded/);
  assert.equal((await current(bob)).subscription!.subscriptionStatus, "expired");
  await apply(prove(bobAttempt.attempt.slug, revived, "SETTLEMENT-3"));
  const bobPaid = (await current(bob)).subscription!;
  await runSubscriptionLifecycle(new Date(bobPaid.currentPeriodEnd), invoicePolicy());
  const due = (await current(bob)).subscription!;
  assert.equal(due.subscriptionStatus, "past_due");
  assert.ok(due.graceEndsAt);
  const dueInvoice = await prisma.subscription_invoices.findFirstOrThrow({ where: { business_slug: bob.businessSlug, status: "open" } });
  await runSubscriptionLifecycle(new Date(due.graceEndsAt), invoicePolicy());
  assert.equal((await current(bob)).subscription!.subscriptionStatus, "expired");
  assert.equal((await prisma.subscription_invoices.findUniqueOrThrow({ where: { slug: dueInvoice.slug } })).status, "void");

  await call("/platform/subscription-revenue", 403, alice);
  const revenue = (await call<{ grossMinor: string; paidInvoices: string }>("/platform/subscription-revenue", 200, platform)).data;
  assert.equal(revenue.grossMinor, String(invoice.totalMinor + renewal.totalMinor + revived.totalMinor));
  assert.equal(revenue.paidInvoices, "3");
  assert.equal(await prisma.billing_tenders.count(), 0);
  assert.equal(await prisma.invoices.count(), 0);
});
