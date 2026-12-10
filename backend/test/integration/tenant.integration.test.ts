import { inspectEnvelope } from "../response-fixture.js";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";

const target = process.env.AUTH_TEST_DATABASE_URL;
if (!target) throw new Error("Set AUTH_TEST_DATABASE_URL to a migrated, disposable local cafe_pos_auth_test database");
const database = new URL(target);
if (!["127.0.0.1", "localhost", "[::1]"].includes(database.hostname) || !/^\/cafe_pos_auth_test(?:_\d+)?$/.test(database.pathname)) {
  throw new Error("This integration test requires a disposable local cafe_pos_auth_test database");
}

const origin = "http://127.0.0.1:5173";
Object.assign(process.env, {
  DATABASE_URL: target,
  PUBLIC_ORIGIN: origin,
  NODE_ENV: "test",
  PAYMENT_ENCRYPTION_KEY: randomBytes(32).toString("base64url"),
  AUTH_TOKEN_SECRET: randomBytes(32).toString("base64url"),
});
const { createApp } = await import("@/app");
const { prisma } = await import("../../src/infrastructure/database/client.js");

type Actor = { cookie: string; csrfToken: string };

test("self-serve tenant registration, business branding, outlet CRUD, and tenant isolation", async () => {
  assert.equal(await prisma.businesses.count(), 0, "Use an empty, migrated test database");
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as { port: number };
  const base = `http://127.0.0.1:${port}/api/v2`;

  async function request<T>(
    path: string,
    options: { method?: string; actor?: Actor; body?: unknown; key?: string; expectStatus: number },
  ) {
    const headers: Record<string, string> = { Origin: origin };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.actor) {
      headers.Cookie = options.actor.cookie;
      if (options.method && options.method !== "GET") headers["X-CSRF-Token"] = options.actor.csrfToken;
    }
    if (options.key) headers["Idempotency-Key"] = options.key;
    const response = await fetch(base + path, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const text = await response.text();
    assert.equal(response.status, options.expectStatus, `${options.method ?? "GET"} ${path}: ${text}`);
    const cookie = response.headers.getSetCookie().find((c) => c.startsWith("cafe_pos_session="))?.split(";")[0];
    return { ...(text ? inspectEnvelope(response, JSON.parse(text)) : {}), cookie } as { data: T; code?: string; cookie?: string; meta?: { requestId: string }; status?: { errors?: { field?: string }[] } };
  }

  try {
    const invalidRegistration = await request("/auth/register", {
      method: "POST", expectStatus: 400,
      body: {
        businessName: "Unsupported Currency Cafe", outletName: "Main", ownerName: "Fixture Owner",
        email: "unsupported-currency@example.test", password: "StrongOwnerPassword!1", currency: "USD",
      },
    });
    assert.equal(invalidRegistration.code, "INVALID_INPUT");
    assert.equal(invalidRegistration.status?.errors?.[0]?.field, "currency");
    assert.equal(await prisma.businesses.count(), 0);

    // 1. Self-serve tenant registration
    const reg1 = await request<{
      businessSlug: string;
      outletSlugs: string[];
      roleSlug: string;
      csrfToken: string;
    }>("/auth/register", {
      method: "POST",
      body: {
        businessName: "Himalayan Roast",
        outletName: "Jhamsikhel Flagship",
        timeZone: "Asia/Kathmandu",
        currency: "NPR",
        ownerName: "Aarav Shrestha",
        email: "aarav@himalayanroast.example",
        password: "StrongOwnerPassword!1",
      },
      expectStatus: 201,
    });
    assert.ok(reg1.cookie);
    assert.equal(reg1.data.roleSlug, "role-owner");
    assert.equal(reg1.data.outletSlugs.length, 1);
    const owner1: Actor = { cookie: reg1.cookie, csrfToken: reg1.data.csrfToken };
    const firstOutletSlug = reg1.data.outletSlugs[0]!;

    // Default register and stations were provisioned
    assert.equal(await prisma.registers.count({ where: { outlet_slug: firstOutletSlug } }), 1);
    assert.equal(await prisma.stations.count({ where: { outlet_slug: firstOutletSlug } }), 2);

    // 2. Duplicate email rejected
    const dup = await request("/auth/register", {
      method: "POST",
      body: {
        businessName: "Other Cafe",
        outletName: "Branch 1",
        ownerName: "Someone Else",
        email: "aarav@himalayanroast.example",
        password: "StrongOwnerPassword!1",
      },
      expectStatus: 409,
    });
    assert.equal(dup.code, "EMAIL_TAKEN");

    // 3. Business branding GET & PATCH
    const bizBefore = await request<{ slug: string; name: string; tagline: string | null }>("/business", {
      actor: owner1,
      expectStatus: 200,
    });
    assert.equal(bizBefore.data.name, "Himalayan Roast");
    assert.equal(bizBefore.data.tagline, null);

    const bizUpdate = await request<{
      name: string;
      tagline: string | null;
      accentColor: string | null;
      supportEmail: string | null;
    }>("/business", {
      method: "PATCH",
      actor: owner1,
      key: "biz-brand-1",
      body: {
        name: "Himalayan Roast Co.",
        tagline: "Single-origin Nepali coffee",
        accentColor: "#6B4226",
        supportEmail: "hello@himalayanroast.example",
      },
      expectStatus: 200,
    });
    assert.equal(bizUpdate.data.name, "Himalayan Roast Co.");
    assert.equal(bizUpdate.data.tagline, "Single-origin Nepali coffee");
    assert.equal(bizUpdate.data.accentColor, "#6B4226");

    const invalidOutlet = await request("/outlets", {
      method: "POST", actor: owner1, key: "create-outlet-unsupported",
      body: { name: "Unsupported currency", currency: "USD" }, expectStatus: 400,
    });
    assert.equal(invalidOutlet.code, "INVALID_INPUT");
    assert.equal(invalidOutlet.status?.errors?.[0]?.field, "currency");

    const unapprovedTax = await request("/outlets", {
      method: "POST", actor: owner1, key: "unapproved-tax-create", expectStatus: 409,
      body: { name: "Tax Enabled", taxEnabled: true, taxRateBps: 765 },
    });
    assert.equal(unapprovedTax.code, "TAX_POLICY_NOT_APPROVED");

    // 4. Create second outlet with tax & receipt settings
    const createdOutlet = await request<{
      slug: string;
      name: string;
      currency: string;
      taxEnabled: boolean;
      taxRateBps: number;
      receiptFooter: string | null;
    }>("/outlets", {
      method: "POST",
      actor: owner1,
      key: "create-outlet-pokhara",
      body: {
        name: "Lakeside Pokhara",
        timeZone: "Asia/Kathmandu",
        currency: " npr ",
        taxEnabled: false,
        taxLabel: "VAT",
        taxRateBps: 1300,
        taxInclusive: false,
        taxId: "PAN-601234567",
        receiptHeader: "Himalayan Roast - Lakeside",
        receiptFooter: "Thank you for visiting!",
        receiptShowTaxId: true,
      },
      expectStatus: 201,
    });
    assert.equal(createdOutlet.data.name, "Lakeside Pokhara");
    assert.equal(createdOutlet.data.currency, "NPR");
    assert.equal(createdOutlet.data.taxEnabled, false);
    assert.equal(createdOutlet.data.taxRateBps, 1300);
    assert.equal(createdOutlet.data.receiptFooter, "Thank you for visiting!");

    // 5. Update outlet settings via PATCH
    const updatedOutlet = await request<{
      name: string;
      taxRateBps: number;
      receiptFooter: string | null;
    }>(`/outlets/${createdOutlet.data.slug}`, {
      method: "PATCH",
      actor: owner1,
      key: "update-outlet-pokhara",
      body: {
        name: "Lakeside Pokhara Roastery",
        taxRateBps: 1000,
        receiptFooter: "See you soon!",
      },
      expectStatus: 200,
    });
    assert.equal(updatedOutlet.data.name, "Lakeside Pokhara Roastery");
    assert.equal(updatedOutlet.data.taxRateBps, 1000);
    assert.equal(updatedOutlet.data.receiptFooter, "See you soon!");

    const invalidUpdate = await request(`/outlets/${createdOutlet.data.slug}`, {
      method: "PATCH", actor: owner1, key: "update-outlet-unsupported",
      body: { currency: "EUR" }, expectStatus: 400,
    });
    assert.equal(invalidUpdate.code, "INVALID_INPUT");
    assert.equal(invalidUpdate.status?.errors?.[0]?.field, "currency");
    assert.equal((await prisma.outlets.findUniqueOrThrow({ where: { slug: createdOutlet.data.slug } })).currency, "NPR");

    const activation = await request(`/outlets/${createdOutlet.data.slug}`, {
      method: "PATCH", actor: owner1, key: "unapproved-tax-enable", expectStatus: 409,
      body: { taxEnabled: true },
    });
    assert.equal(activation.code, "TAX_POLICY_NOT_APPROVED");

    // 6. Second tenant isolation check
    const reg2 = await request<{
      businessSlug: string;
      outletSlugs: string[];
      csrfToken: string;
    }>("/auth/register", {
      method: "POST",
      body: {
        businessName: "Valley Espresso",
        outletName: "Boudha",
        ownerName: "Maya Tamang",
        email: "maya@valleyespresso.example",
        password: "StrongOwnerPassword!2",
      },
      expectStatus: 201,
    });
    const owner2: Actor = { cookie: reg2.cookie!, csrfToken: reg2.data.csrfToken };

    const biz2 = await request<{ name: string }>("/business", { actor: owner2, expectStatus: 200 });
    assert.equal(biz2.data.name, "Valley Espresso");

    // Tenant 2 cannot read or update Tenant 1's outlet
    await request(`/outlets/${createdOutlet.data.slug}`, { actor: owner2, expectStatus: 404 });
    await request(`/outlets/${createdOutlet.data.slug}`, {
      method: "PATCH",
      actor: owner2,
      key: "cross-tenant-patch",
      body: { name: "Hijacked" },
      expectStatus: 404,
    });

    await request(`/outlets/${firstOutletSlug}/billing/gateways`, { actor: owner2, expectStatus: 404 });
    await request(`/outlets/${firstOutletSlug}/billing/gateways/esewa`, {
      method: "PUT", actor: owner2, key: "cross-tenant-gateway",
      body: { mode: "sandbox", enabled: true, merchantId: "Other merchant", secretKey: "fixture-secret" },
      expectStatus: 404,
    });

    // 7. Per-outlet multi-gateway configuration (eSewa + Khalti)
    await request(`/outlets/${firstOutletSlug}/billing/gateways/esewa`, {
      method: "PUT",
      actor: owner1,
      key: "gw-esewa-1",
      body: { mode: "sandbox", enabled: true, merchantId: "EPAYTEST", secretKey: "8gBm/:&EnhH.1/q" },
      expectStatus: 200,
    });
    await request(`/outlets/${firstOutletSlug}/billing/gateways/khalti`, {
      method: "PUT",
      actor: owner1,
      key: "gw-khalti-1",
      body: { mode: "sandbox", enabled: true, merchantId: "khalti-pub-123", secretKey: "khalti-secret-123456" },
      expectStatus: 200,
    });
    const methods = await request<{ esewa: string | null; khalti: string | null }>(
      `/outlets/${firstOutletSlug}/billing/methods`,
      { actor: owner1, expectStatus: 200 },
    );
    assert.equal(methods.data.esewa, "sandbox");
    assert.equal(methods.data.khalti, "sandbox");
    const tenantA = `/outlets/${firstOutletSlug}/billing`;
    const tenantB = `/outlets/${reg2.data.outletSlugs[0]}/billing`;
    const otherMethods = (await request<Record<string, string | null>>(`${tenantB}/methods`, { actor: owner2, expectStatus: 200 })).data;
    assert.equal(otherMethods.esewa, null);
    assert.equal(otherMethods.khalti, null);
    const otherSettings = await request<unknown[]>(`${tenantB}/gateways`, { actor: owner2, expectStatus: 200 });
    assert.deepEqual(otherSettings.data, []);

    const khaltiProfile = { mode: "sandbox", enabled: false, merchantId: "khalti-pub-123" };
    const toggle = { method: "PUT", actor: owner1, key: "gw-khalti-toggle", body: khaltiProfile, expectStatus: 200 };
    const before = await prisma.outlet_payment_gateways.findUniqueOrThrow({ where: { outlet_slug_provider: { outlet_slug: firstOutletSlug, provider: "khalti" } } });
    const toggled = await request<{ enabled: boolean }>(`${tenantA}/gateways/khalti`, toggle);
    assert.equal(toggled.data.enabled, false);
    const replay = await request(`${tenantA}/gateways/khalti`, toggle);
    assert.deepEqual(replay.data, toggled.data);
    assert.equal(replay.code, toggled.code);
    assert.notEqual(replay.meta?.requestId, toggled.meta?.requestId);
    assert.equal(await prisma.audit_logs.count({ where: { outlet_slug: firstOutletSlug, target_slug: before.slug, action: "payment.gateway_configured" } }), 2);
    const after = await prisma.outlet_payment_gateways.findUniqueOrThrow({ where: { slug: before.slug } });
    assert.equal(after.secret_key, before.secret_key);
    const invalidProfile = await request(`${tenantA}/gateways/khalti`, {
      ...toggle, key: "gw-khalti-change-profile", body: { ...khaltiProfile, mode: "live" }, expectStatus: 400,
    });
    assert.equal(invalidProfile.code, "GATEWAY_SECRET_REQUIRED");

    for (const provider of ["fonepay", "nepalpay"]) {
      const unsupported = await request(`${tenantA}/gateways/${provider}`, {
        ...toggle, key: `unsupported-${provider}`, body: { ...khaltiProfile, secretKey: "fixture-secret" }, expectStatus: 501,
      });
      assert.equal(unsupported.code, "GATEWAY_NOT_IMPLEMENTED");
    }

    const station = await prisma.stations.findFirstOrThrow({ where: { outlet_slug: firstOutletSlug } });
    const menu = await request<{ slug: string }>(`/outlets/${firstOutletSlug}/counter/menu`, {
      method: "POST", actor: owner1, key: "tenant-a-menu", expectStatus: 201,
      body: { name: "Tea", category: "Drinks", stationSlug: station.slug, basePricePaisa: 10000 },
    });
    const sale = await request<{ billSlugs: string[] }>(`${tenantA}/counter-orders`, {
      method: "POST", actor: owner1, key: "tenant-a-bill", expectStatus: 201,
      body: { expectedSubtotalPaisa: 10000, items: [{ productSlug: menu.data.slug, quantity: 1 }] },
    });
    const bill = sale.data.billSlugs[0]!;
    const tender = await request<{ tenderSlug: string }>(`${tenantA}/bills/${bill}/tenders`, {
      method: "POST", actor: owner1, key: "tenant-a-tender", expectStatus: 201,
      body: { method: "esewa", amountPaisa: 5000, expectedVersion: 1 },
    });
    const attempt = `/tenders/${tender.data.tenderSlug}`;
    for (const prefix of [tenantA, tenantB]) {
      await request(`${prefix}/bills/${bill}`, { actor: owner2, expectStatus: 404 });
      await request(`${prefix}${attempt}/checkout`, { actor: owner2, expectStatus: 404 });
      await request(`${prefix}${attempt}/verify`, { method: "POST", actor: owner2, key: "tenant-b-verify", expectStatus: 404 });
    }

    // Import-like data preserves the legacy setting until an authorized manager corrects it.
    const checkout = await request<{ paymentLink: { url: string } }>(`${tenantA}${attempt}/checkout`, { actor: owner1, expectStatus: 200 });
    const token = new URL(checkout.data.paymentLink.url).hash.slice(1);
    const saleInput = { expectedSubtotalPaisa: 10000, items: [{ productSlug: menu.data.slug, quantity: 1 }] };
    await prisma.outlets.update({ where: { slug: firstOutletSlug }, data: { currency: "USD" } });
    const legacySettings = await request<{ currency: string }>(`/outlets/${firstOutletSlug}`, {
      method: "PATCH", actor: owner1, key: "legacy-outlet-unrelated-edit",
      body: { receiptFooter: "Fixture footer" }, expectStatus: 200,
    });
    assert.equal(legacySettings.data.currency, "USD");
    const blockedSale = await request(`${tenantA}/counter-orders`, {
      method: "POST", actor: owner1, key: "legacy-outlet-sale", body: saleInput, expectStatus: 409,
    });
    assert.equal(blockedSale.code, "OUTLET_CURRENCY_REVIEW_REQUIRED");
    const blockedTender = await request(`${tenantA}/bills/${bill}/tenders`, {
      method: "POST", actor: owner1, key: "legacy-outlet-tender", expectStatus: 409,
      body: { method: "bank_transfer", amountPaisa: 5000, expectedVersion: 2, reference: "fixture-bank-transfer" },
    });
    assert.equal(blockedTender.code, "OUTLET_CURRENCY_REVIEW_REQUIRED");
    const blockedCheckout = await request(`${tenantA}${attempt}/checkout`, { actor: owner1, expectStatus: 409 });
    assert.equal(blockedCheckout.code, "OUTLET_CURRENCY_REVIEW_REQUIRED");
    const blockedLink = await fetch(base + "/payments/checkout", { headers: { Authorization: "Bearer " + token } });
    assert.equal(blockedLink.status, 404);
    const existingBill = await request<{ totalPaisa: number }>(`${tenantA}/bills/${bill}`, { actor: owner1, expectStatus: 200 });
    assert.equal(existingBill.data.totalPaisa, 10000);
    await request(`/outlets/${firstOutletSlug}`, {
      method: "PATCH", actor: owner2, key: "foreign-currency-correction", body: { currency: "NPR" }, expectStatus: 404,
    });
    const corrected = await request<{ currency: string }>(`/outlets/${firstOutletSlug}`, {
      method: "PATCH", actor: owner1, key: "legacy-outlet-correction", body: { currency: "NPR" }, expectStatus: 200,
    });
    assert.equal(corrected.data.currency, "NPR");
    await request(`${tenantA}/counter-orders`, {
      method: "POST", actor: owner1, key: "legacy-outlet-sale", body: saleInput, expectStatus: 201,
    });
    assert.equal((await prisma.bills.findUniqueOrThrow({ where: { slug: bill } })).total_paisa, 10000);
    assert.equal((await prisma.billing_tenders.findUniqueOrThrow({ where: { slug: tender.data.tenderSlug } })).amount_paisa, 5000);

    await prisma.outlets.update({ where: { slug: firstOutletSlug }, data: { tax_enabled: true } });
    const heldTax = await request(`${tenantA}/counter-orders`, {
      method: "POST", actor: owner1, key: "unapproved-tax-order", body: saleInput, expectStatus: 409,
    });
    assert.equal(heldTax.code, "TAX_POLICY_NOT_APPROVED");
    const heldTaxTender = await request(`${tenantA}/bills/${bill}/tenders`, {
      method: "POST", actor: owner1, key: "unapproved-tax-tender", expectStatus: 409,
      body: { method: "bank_transfer", amountPaisa: 5000, expectedVersion: 2, reference: "fixture-tax-transfer" },
    });
    assert.equal(heldTaxTender.code, "TAX_POLICY_NOT_APPROVED");
    const heldTaxCheckout = await request(`${tenantA}${attempt}/checkout`, { actor: owner1, expectStatus: 409 });
    assert.equal(heldTaxCheckout.code, "TAX_POLICY_NOT_APPROVED");
    assert.equal(await fetch(base + "/payments/checkout", { headers: { Authorization: "Bearer " + token } })
      .then(response => response.status), 404);
    await request(`/outlets/${firstOutletSlug}`, {
      method: "PATCH", actor: owner2, key: "foreign-tax-disable", body: { taxEnabled: false }, expectStatus: 404,
    });
    const retained = await request<{ taxEnabled: boolean }>(`/outlets/${firstOutletSlug}`, {
      method: "PATCH", actor: owner1, key: "legacy-tax-retained", body: { receiptFooter: "Still under review" }, expectStatus: 200,
    });
    assert.equal(retained.data.taxEnabled, true);
    await request(`/outlets/${firstOutletSlug}`, {
      method: "PATCH", actor: owner1, key: "legacy-tax-disable", body: { taxEnabled: false }, expectStatus: 200,
    });
    await request(`${tenantA}/counter-orders`, {
      method: "POST", actor: owner1, key: "unapproved-tax-order", body: saleInput, expectStatus: 201,
    });

    // A legacy tender with a mismatched outlet and bill must not surface through either outlet.
    await prisma.billing_tenders.update({
      where: { slug: tender.data.tenderSlug }, data: { outlet_slug: reg2.data.outletSlugs[0]! },
    });
    const ownerBill = await request<{ tenders: unknown[] }>(`${tenantA}/bills/${bill}`, { actor: owner1, expectStatus: 200 });
    assert.deepEqual(ownerBill.data.tenders, []);
    await request(`${tenantB}${attempt}/checkout`, { actor: owner2, expectStatus: 404 });
    await request(`${tenantB}${attempt}/verify`, { method: "POST", actor: owner2, key: "malformed-tender", expectStatus: 404 });

    // A historical confirmed tender with inconsistent ownership cannot enter a settlement.
    const malformed = await prisma.billing_tenders.update({
      where: { slug: tender.data.tenderSlug },
      data: { status: "confirmed", confirmed_at: new Date(), reference: "fixture-foreign-confirmation" },
    });
    const unmatched = await request<{ tenders: unknown[] }>(`${tenantB}/settlements/unmatched?method=esewa`, {
      actor: owner2, expectStatus: 200,
    });
    assert.deepEqual(unmatched.data.tenders, []);
    const reconcile = await request(`${tenantB}/settlements`, {
      method: "POST", actor: owner2, key: "malformed-settlement", expectStatus: 409,
      body: {
        method: "esewa", depositReference: "fixture-foreign-deposit",
        settlementDate: malformed.business_date.toISOString().slice(0, 10),
        tenderSlugs: [malformed.slug], feePaisa: 0, netPaisa: malformed.amount_paisa,
      },
    });
    assert.equal(reconcile.code, "SETTLEMENT_ITEMS_CHANGED");

    const inventoryA = `/outlets/${firstOutletSlug}/inventory`;
    const inventoryB = `/outlets/${reg2.data.outletSlugs[0]}/inventory`;
    const stockBody = { name: "Coffee beans", unit: "gram", threshold: 0 };
    const source = await request<{ slug: string }>(`${inventoryA}/items`, {
      method: "POST", actor: owner1, key: "tenant-a-stock", body: stockBody, expectStatus: 201,
    });
    const destination = await request<{ slug: string }>(`${inventoryB}/items`, {
      method: "POST", actor: owner2, key: "tenant-b-stock", body: stockBody, expectStatus: 201,
    });
    await request(`${inventoryA}/transfers`, {
      method: "POST", actor: owner1, key: "cross-tenant-transfer", expectStatus: 404,
      body: { sourceSlug: source.data.slug, destinationSlug: destination.data.slug, quantity: 1 },
    });

    // The legacy foreign keys independently allow both stock records, so inject this invalid association.
    const malformedTransfer = "transfer-cross-tenant-fixture";
    const creator = await prisma.users.findUniqueOrThrow({ where: { email: "aarav@himalayanroast.example" } });
    await prisma.resource_slugs.create({ data: { slug: malformedTransfer, kind: "transfer" } });
    await prisma.stock_transfers.create({
      data: {
        slug: malformedTransfer, source_slug: source.data.slug, destination_slug: destination.data.slug,
        created_by: creator.slug, quantity: 1,
      },
    });
    for (const [prefix, actor] of [[inventoryA, owner1], [inventoryB, owner2]] as const) {
      const transfers = await request<unknown[]>(`${prefix}/transfers`, { actor, expectStatus: 200 });
      assert.deepEqual(transfers.data, []);
    }
    await request(`${inventoryA}/transfers/${malformedTransfer}/advance`, {
      method: "POST", actor: owner1, key: "dispatch-cross-tenant", expectStatus: 404,
      body: { action: "dispatch", expectedVersion: 1 },
    });

  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    await prisma.$disconnect();
  }
});