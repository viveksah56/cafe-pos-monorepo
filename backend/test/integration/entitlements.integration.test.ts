import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { readEnvelope } from "../response-fixture.js";

const database = new URL(process.env.AUTH_TEST_DATABASE_URL ?? "postgresql://invalid/invalid");
if (!["127.0.0.1", "localhost", "[::1]"].includes(database.hostname) || !/^\/cafe_pos_auth_test(?:_\d+)?$/.test(database.pathname)) {
  throw new Error("Use a migrated disposable local PostgreSQL database.");
}
const origin = "http://127.0.0.1:5173";
Object.assign(process.env, {
  NODE_ENV: "test", DATABASE_URL: database.href, PUBLIC_ORIGIN: origin, SUBSCRIPTION_ENFORCEMENT: "managed",
  AUTH_TOKEN_SECRET: randomBytes(32).toString("base64url"), PAYMENT_ENCRYPTION_KEY: randomBytes(32).toString("base64url"),
  ENABLE_MERCHANT_PAYMENTS: "true", PLATFORM_SUBSCRIPTION_POLICY_REF: "ENTITLEMENT-FIXTURE", PLATFORM_SUBSCRIPTION_TAX_BPS: "0",
});
const { createApp } = await import("@/app");
const { env } = await import("@/config/env");
const { tokenDigest } = await import("@/shared/security/tokens");
const { prisma } = await import("@/infrastructure/database/client");
const { serializableTransaction } = await import("@/infrastructure/database/transactions");
const { createPlan, publishPlanVersion } = await import("@/modules/subscriptions/plans/services/plans.service");
const { claimPlatformPayment, applyPlatformVerification } = await import("@/modules/subscriptions/billing/services/subscription-payment.service");

type Session = { businessSlug: string; userSlug: string; outletSlugs: string[]; csrfToken: string };
type Actor = Session & { cookie: string };
type Usage = { used: number; maximum: number | null; canCreate: boolean; excess: number; overLimit: boolean; unlimited: boolean };
type Access = { access: string; plan: { version: number } | null; limits: Record<string, Usage>; features: Record<string, boolean> };
const password = "FixturePasswordPlan!2026";
const grants = (outlets: number | null) => [
  ...Object.entries({ max_outlets: outlets, max_staff: 2, max_registers: 2, max_devices: 1 })
    .map(([key, limit]) => ({ key, enabled: true, limit })),
  ...["pos", "digital_payments", "inventory"].map(key => ({ key, enabled: true, limit: null })),
  { key: "procurement", enabled: false, limit: null },
];
const terms = (outlets: number | null) => ({
  trialDays: 7, graceDays: 3, prices: [{ interval: "monthly" as const, amountMinor: 20000 }], features: grants(outlets),
});

async function makePlan(slug: string, outlets: number | null) {
  const plan = await serializableTransaction(db => createPlan(db, {
    slug, name: "Test plan", description: "Test", active: true, version: terms(outlets),
  }));
  return (await prisma.subscription_plan_prices.findFirstOrThrow({ where: { version_slug: plan.versionSlug } })).slug;
}

test("managed entitlements preserve recovery and enforce scoped capacity under concurrency", async t => {
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await prisma.$disconnect();
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = "http://127.0.0.1:" + address.port + "/api/v2";
  let sequence = 0;
  async function request(path: string, actor?: Actor, body?: unknown, method = body === undefined ? "GET" : "POST") {
    const headers = new Headers({ Origin: origin });
    if (actor) {
      headers.set("Cookie", actor.cookie);
      headers.set("X-CSRF-Token", actor.csrfToken);
    }
    if (body !== undefined) {
      headers.set("Content-Type", "application/json");
      headers.set("Idempotency-Key", "entitlement-fixture-" + ++sequence);
    }
    return fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  }
  async function call<T>(path: string, status: number, actor?: Actor, body?: unknown, method?: string) {
    const response = await request(path, actor, body, method);
    const data = await readEnvelope<T>(response);
    assert.equal(response.status, status, path + " " + data.code);
    return { ...data, response };
  }
  const registration = (name: string, priceSlug?: string, startTrial = true) => ({
    businessName: name, outletName: "Main Café", ownerName: "Owner", email: name.toLowerCase() + "@example.test",
    password, ...(priceSlug ? { subscription: { priceSlug, startTrial } } : {}),
  });
  async function signup(name: string, priceSlug?: string, startTrial = true): Promise<Actor> {
    const result = await call<Session>("/auth/register", 201, undefined, registration(name, priceSlug, startTrial));
    return { ...result.data, cookie: result.response.headers.get("set-cookie")!.split(";")[0]! };
  }
  const path = (actor: Actor) => "/businesses/" + actor.businessSlug + "/subscription";
  const access = async (actor: Actor) => (await call<Access>(path(actor) + "/entitlements", 200, actor)).data;
  const price = await makePlan("fixture-capacity", 2);
  assert.equal((await call("/auth/register", 403, undefined, registration("NoPlan"))).code, "SUBSCRIPTION_REQUIRED");
  env.SUBSCRIPTION_ENFORCEMENT = "off";
  const legacy = await signup("Legacy");
  env.SUBSCRIPTION_ENFORCEMENT = "managed";
  assert.equal((await access(legacy)).access, "legacy");
  const alice = await signup("Alice", price);
  const pending = await signup("Pending", price, false);
  assert.equal((await access(alice)).access, "operational");
  assert.equal((await access(pending)).access, "required");
  await call(path(alice) + "/entitlements", 404, pending);
  await call(path(alice) + "/usage", 404, pending);
  await call("/outlets", 403, pending, { name: "Blocked café" });
  const unlimitedPrice = await makePlan("fixture-unlimited", null);
  const unlimited = await signup("Unlimited", unlimitedPrice);
  assert.equal((await access(unlimited)).limits.max_outlets?.unlimited, true);
  await call("/outlets", 201, unlimited, { name: "Unlimited branch" });
  assert.equal((await call("/outlets", 409, unlimited, { name: "Defaults would exceed the register limit" })).code, "PLAN_REGISTER_LIMIT_REACHED");
  assert.equal(await prisma.outlets.count({ where: { business_slug: unlimited.businessSlug } }), 2);
  await call("/outlets", 201, unlimited, { name: "Branch without register", seedDefaults: false });
  const clock = Date.now();
  await prisma.business_subscriptions.update({ where: { business_slug: unlimited.businessSlug },
    data: { status: "active", period_start: new Date(clock - 31 * 86_400_000), period_end: new Date(clock - 1000) } });
  assert.equal((await access(unlimited)).access, "grace", "a delayed job does not extend or skip the plan's grace window");


  const outlets = await Promise.all(["West branch", "East branch"].map(name => request("/outlets", alice, { name })));
  assert.deepEqual(outlets.map(response => response.status).sort(), [201, 409]);
  assert.equal((await readEnvelope(outlets.find(response => response.status === 409)!)).code, "PLAN_OUTLET_LIMIT_REACHED");
  assert.equal((await access(alice)).limits.max_outlets?.used, 2);
  const outletSlug = alice.outletSlugs[0]!;
  const outlet = "/outlets/" + outletSlug;
  assert.equal((await call(outlet + "/equipment/registers", 409, alice, { name: "Extra register" })).code, "PLAN_REGISTER_LIMIT_REACHED");
  await call(outlet + "/device-enrollments", 201, alice, { kind: "register", name: "Terminal one" });
  assert.equal((await call(outlet + "/device-enrollments", 409, alice, { kind: "register", name: "Terminal two" })).code, "PLAN_DEVICE_LIMIT_REACHED");
  assert.equal((await call(outlet + "/purchasing/suppliers", 403, alice, { name: "Fixture vendor" })).code, "FEATURE_NOT_AVAILABLE");

  const inviteBody = { roleSlug: "role-cashier", outletSlugs: [outletSlug], expiresAt: new Date(Date.now() + 60_000).toISOString() };
  const invitations = [];
  for (const name of ["staff-a", "staff-b"]) {
    const invite = await call<{ inviteToken: string }>("/staff/invitations", 201, alice, { ...inviteBody, identifier: name + "@example.test" });
    invitations.push({ inviteToken: invite.data.inviteToken, displayName: name, password });
  }
  const accepted = await Promise.all(invitations.map(body => request("/staff/invitations/accept", undefined, body)));
  assert.deepEqual(accepted.map(response => response.status).sort(), [201, 409]);
  assert.equal((await readEnvelope(accepted.find(response => response.status === 409)!)).code, "PLAN_STAFF_LIMIT_REACHED");
  const member = (await readEnvelope<{ slug: string }>(accepted.find(response => response.status === 201)!)).data;
  const staff = await prisma.users.findUniqueOrThrow({ where: { slug: member.slug } });
  const login = await call<Session>("/auth/login", 200, undefined, { identifier: staff.email, password });
  const cashier: Actor = { ...login.data, cookie: login.response.headers.get("set-cookie")!.split(";")[0]! };
  assert.deepEqual((await access(cashier)).limits, {});
  await call(path(alice) + "/usage", 403, cashier);
  assert.equal((await call("/outlets", 403, cashier, { name: "Permission test" })).code, "PERMISSION_DENIED");
  await call("/staff/memberships/" + member.slug, 200, alice, { roleSlug: "role-cashier", outletSlugs: [outletSlug], status: "suspended" }, "PUT");
  const rejected = invitations.find(item => item.displayName !== staff.name)!;
  await call("/staff/invitations/accept", 201, undefined, rejected);
  assert.equal((await call("/staff/memberships/" + member.slug, 409, alice,
    { roleSlug: "role-cashier", outletSlugs: [outletSlug], status: "active" }, "PUT")).code, "PLAN_STAFF_LIMIT_REACHED");

  const station = await prisma.stations.findFirstOrThrow({ where: { outlet_slug: outletSlug } });
  const item = (await call<{ slug: string }>(outlet + "/counter/menu", 201, alice,
    { name: "Latte", category: "Drinks", stationSlug: station.slug, basePricePaisa: 10000 })).data;
  assert.equal((await call(outlet + "/equipment/stations", 403, alice, { name: "Other bar", kind: "bar" })).code, "FEATURE_NOT_AVAILABLE");
  await call(outlet + "/billing/gateways/esewa", 200, alice,
    { enabled: true, mode: "sandbox", merchantId: "EPAYTEST", secretKey: "fixture-secret" }, "PUT");
  const order = { expectedSubtotalPaisa: 10000, items: [{ productSlug: item.slug, quantity: 1 }] };
  const bill = (await call<{ billSlugs: string[] }>(outlet + "/billing/counter-orders", 201, alice, order)).data.billSlugs[0]!;
  const billPath = outlet + "/billing/bills/" + bill;
  const before = (await call<{ version: number }>(billPath, 200, alice)).data;
  const tender = (await call<{ tenderSlug: string }>(billPath + "/tenders", 201, alice,
    { method: "esewa", amountPaisa: 10000, expectedVersion: before.version })).data.tenderSlug;
  const tenderPath = outlet + "/billing/tenders/" + tender;
  await call(tenderPath + "/checkout", 200, alice);
  const publicToken = randomBytes(32).toString("base64url");
  await prisma.resource_slugs.create({ data: { slug: "table-guest-entitlement", kind: "table" } });
  await prisma.dining_tables.create({ data: { slug: "table-guest-entitlement", outlet_slug: outletSlug, name: "Guest table",
    seats: 4, party_size: 1, menu_token_hash: tokenDigest(publicToken) } });
  const guestMenu = await fetch(base + "/guest/table/menu", { headers: { Authorization: "Bearer " + publicToken } });
  assert.equal(guestMenu.status, 404);
  assert.equal((await readEnvelope(guestMenu)).code, "GUEST_LINK_UNAVAILABLE");
  await prisma.business_subscriptions.update({ where: { business_slug: alice.businessSlug }, data: { trial_ends_at: new Date(Date.now() - 2000) } });
  assert.equal((await access(alice)).access, "expired");
  assert.equal((await call<Record<string, unknown>>(outlet + "/billing/methods", 200, alice)).data.esewa, null);
  assert.equal((await call(outlet + "/billing/counter-orders", 403, alice, order)).code, "SUBSCRIPTION_EXPIRED");
  const localFetch = fetch;
  t.mock.method(globalThis, "fetch", (url: string | URL, options?: RequestInit) => {
    if (url instanceof URL && url.hostname === "rc.esewa.com.np") return Promise.resolve(Response.json({
      status: "COMPLETE", transaction_uuid: tender, product_code: "EPAYTEST", total_amount: "100.00", ref_id: "entitlement-recovery",
    }));
    return localFetch(url, options);
  });
  assert.equal((await call<{ state: string }>(tenderPath + "/verify", 200, alice, {})).data.state, "confirmed");
  const settled = (await call<{ version: number }>(billPath, 200, alice)).data;
  await call(billPath + "/receipt", 201, alice, { expectedVersion: settled.version });

  // Payment and renewal APIs remain available when the operational term expires.
  const activation = (await call<{ invoice: { slug: string; totalMinor: number } }>(path(alice) + "/checkout", 200, alice, { priceSlug: price })).data.invoice;
  async function payInvoice(invoice: { slug: string; totalMinor: number }, key: string, now?: Date) {
    const { attempt } = await serializableTransaction(db => claimPlatformPayment(db, alice.businessSlug, invoice.slug, "fixture", "platform", key));
    const paidAt = new Date();
    await serializableTransaction(db => applyPlatformVerification(db, {
      provider: "fixture", merchantScope: "platform", attemptSlug: attempt.slug, merchantReference: attempt.slug, providerReference: key,
      amountMinor: invoice.totalMinor, currency: "NPR", outcome: "complete", paidAt,
    }, now ?? paidAt));
  }
  await payInvoice(activation, "activate-entitlement");
  const v2 = await serializableTransaction(db => publishPlanVersion(db, "fixture-capacity", terms(1)));
  const triggerPrice = (await prisma.subscription_plan_prices.findFirstOrThrow({ where: { version_slug: v2.versionSlug } })).slug;
  await call(path(alice) + "/change-plan", 200, alice, { priceSlug: triggerPrice });
  assert.equal((await access(alice)).plan?.version, 1);
  const renewal = (await call<{ invoice: { slug: string; totalMinor: number } }>(path(alice) + "/renew", 200, alice, {})).data.invoice;
  const boundary = (await prisma.business_subscriptions.findUniqueOrThrow({ where: { business_slug: alice.businessSlug } })).period_end!;
  await payInvoice(renewal, "verified-downgrade", boundary);
  const reduced = await access(alice);
  assert.equal(reduced.plan?.version, 2);
  assert.equal(reduced.limits.max_outlets?.excess, 1);
  assert.equal(reduced.limits.max_outlets?.overLimit, true);
  await call("/outlets", 409, alice, { name: "Third outlet" });
  assert.equal(await prisma.outlets.count({ where: { business_slug: alice.businessSlug } }), 2);
  const audit = await prisma.audit_logs.findFirst({ where: { business_slug: alice.businessSlug, action: "subscription.operation_denied" } });
  assert.ok(audit?.request_ref);

  const capacityVersion = await serializableTransaction(db => publishPlanVersion(db, "fixture-unlimited", terms(3)));
  const boundedPrice = (await prisma.subscription_plan_prices.findFirstOrThrow({ where: { version_slug: capacityVersion.versionSlug } })).slug;
  await call(path(unlimited) + "/change-plan", 200, unlimited, { priceSlug: boundedPrice });
  const due = (await call<{ invoice: { slug: string; totalMinor: number } }>(path(unlimited) + "/renew", 200, unlimited, {})).data.invoice;
  const { attempt } = await serializableTransaction(db =>
    claimPlatformPayment(db, unlimited.businessSlug, due.slug, "fixture", "platform", "capacity-renewal"));
  const checkoutTime = new Date();
  const [additional, verified] = await Promise.all([
    request("/outlets", unlimited, { name: "In-flight outlet", seedDefaults: false }),
    serializableTransaction(db => applyPlatformVerification(db, {
      provider: "fixture", merchantScope: "platform", attemptSlug: attempt.slug, merchantReference: attempt.slug,
      providerReference: "capacity-renewal", amountMinor: due.totalMinor, currency: "NPR", outcome: "complete", paidAt: checkoutTime,
    }, checkoutTime)),
  ]);
  assert.ok([201, 409].includes(additional.status));
  assert.equal(verified.state, "confirmed");
  const actual = (await access(unlimited)).limits.max_outlets!;
  assert.equal(actual.maximum, 3);
  assert.equal(actual.used, additional.status === 201 ? 4 : 3);
  assert.equal(actual.canCreate, false);
  await call("/outlets", 409, unlimited, { name: "After renewal", seedDefaults: false });
});
