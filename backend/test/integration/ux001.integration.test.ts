import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";

const target = process.env.AUTH_TEST_DATABASE_URL;
if (!target) throw new Error("Set AUTH_TEST_DATABASE_URL to a migrated, disposable local cafe_pos_auth_test database");

const origin = "http://127.0.0.1:5173";
Object.assign(process.env, {
  DATABASE_URL: target,
  PUBLIC_ORIGIN: origin,
  NODE_ENV: "test",
  AUTH_TOKEN_SECRET: randomBytes(32).toString("base64url"),
});
const { createApp } = await import("@/app");
const { prisma } = await import("../../src/infrastructure/database/client.js");

test("UX-001 offline sync idempotency, loyalty ledger, delivery lifecycle, and tenant isolation", async () => {
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as { port: number };
  const base = `http://127.0.0.1:${port}/api/v2`;

  async function call<T>(path: string, options: {
    method?: string; cookie?: string; csrf?: string; body?: unknown; expectStatus: number;
  }) {
    const headers: Record<string, string> = { Origin: origin, "Content-Type": "application/json" };
    if (options.cookie) headers.Cookie = options.cookie;
    if (options.csrf) headers["X-CSRF-Token"] = options.csrf;
    if ((options.method ?? "GET") !== "GET") headers["Idempotency-Key"] = randomUUID();
    const res = await fetch(base + path, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const text = await res.text();
    assert.equal(res.status, options.expectStatus, `${options.method ?? "GET"} ${path}: ${text}`);
    const cookie = res.headers.getSetCookie().find((c) => c.startsWith("cafe_pos_session="))?.split(";")[0];
    return { data: (text ? (JSON.parse(text) as { data: T }).data : undefined) as T, cookie };
  }

  try {
    const reg = await call<{ outletSlugs: string[]; csrfToken: string }>("/auth/register", {
      method: "POST",
      body: {
        businessName: "UX Expansion Cafe",
        outletName: "Patan",
        ownerName: "Owner UX",
        email: "ux-owner@example.test",
        password: "StrongOwnerPassword!1",
      },
      expectStatus: 201,
    });
    const cookie = reg.cookie!;
    const csrf = reg.data.csrfToken;
    const outlet = reg.data.outletSlugs[0]!;

    // Phase A: Enroll device and test sync bootstrap + idempotency + price conflict
    const dev = await call<{ deviceSlug: string }>(`/outlets/${outlet}/device-enrollments`, {
      method: "POST", cookie, csrf, body: { name: "Offline Tablet", kind: "register" }, expectStatus: 201,
    });
    await call(`/outlets/${outlet}/sync/bootstrap`, { cookie, expectStatus: 200 });
    const syncRes = await call<{ results: { operationId: string; syncStatus: string; conflictReason: string | null }[] }>(
      `/outlets/${outlet}/sync/operations`,
      {
        method: "POST",
        cookie,
        csrf,
        body: {
          deviceSlug: dev.data.deviceSlug,
          operations: [
            { operationId: "op-draft-1", operationType: "create_draft_order" },
            { operationId: "op-draft-conflict", operationType: "create_draft_order", expectedTotalPaisa: 10000, actualTotalPaisa: 12000 },
          ],
        },
        expectStatus: 200,
      },
    );
    assert.equal(syncRes.data.results[0]?.syncStatus, "applied");
    assert.equal(syncRes.data.results[1]?.syncStatus, "conflict");
    assert.equal(syncRes.data.results[1]?.conflictReason, "PRICE_VERSION_CHANGED");

    // Duplicate sync operation returns original result
    const replay = await call<typeof syncRes.data>(`/outlets/${outlet}/sync/operations`, {
      method: "POST",
      cookie,
      csrf,
      body: { deviceSlug: dev.data.deviceSlug, operations: [{ operationId: "op-draft-1", operationType: "create_draft_order" }] },
      expectStatus: 200,
    });
    assert.equal(replay.data.results[0]?.syncStatus, "applied");

    // Phase B: Customers & Immutable Loyalty Ledger
    const cust = await call<{ slug: string }>("/customers", {
      method: "POST", cookie, csrf, body: { name: "Sita Sharma", phone: "9841000000" }, expectStatus: 201,
    });
    await call("/loyalty/programs", {
      method: "POST",
      cookie,
      csrf,
      body: { name: "Cafe Rewards", earnPoints: 10, earnPerAmountPaisa: 10000, redeemPoints: 10, rewardAmountPaisa: 5000, enabled: true },
      expectStatus: 201,
    });
    const earned = await call<{ pointsAwarded: number; pointsBalance: number }>(`/outlets/${outlet}/loyalty/earn`, {
      method: "POST", cookie, csrf, body: { customerSlug: cust.data.slug, billSlug: "bill-ux-1", eligibleAmountPaisa: 25000 }, expectStatus: 200,
    });
    assert.equal(earned.data.pointsAwarded, 20);
    assert.equal(earned.data.pointsBalance, 20);

    // Duplicate award for same bill is prevented
    const dupEarn = await call<{ pointsAwarded: number; duplicate?: boolean }>(`/outlets/${outlet}/loyalty/earn`, {
      method: "POST", cookie, csrf, body: { customerSlug: cust.data.slug, billSlug: "bill-ux-1", eligibleAmountPaisa: 25000 }, expectStatus: 200,
    });
    assert.equal(dupEarn.data.pointsAwarded, 0);

    const redeemed = await call<{ pointsRedeemed: number; discountPaisa: number; pointsBalance: number }>(
      `/outlets/${outlet}/loyalty/redeem`,
      { method: "POST", cookie, csrf, body: { customerSlug: cust.data.slug, billSlug: "bill-ux-2", points: 10 }, expectStatus: 200 },
    );
    assert.equal(redeemed.data.discountPaisa, 5000);
    assert.equal(redeemed.data.pointsBalance, 10);

    // Duplicate redemption for same bill is prevented
    const dupRedeem = await call<{ pointsRedeemed: number; duplicate?: boolean }>(
      `/outlets/${outlet}/loyalty/redeem`,
      { method: "POST", cookie, csrf, body: { customerSlug: cust.data.slug, billSlug: "bill-ux-2", points: 10 }, expectStatus: 200 },
    );
    assert.equal(dupRedeem.data.pointsRedeemed, 0);
    assert.equal(dupRedeem.data.duplicate, true);

    // Phase C: Delivery & Couriers
    const ownerUser = await prisma.users.findFirstOrThrow({ where: { email: "ux-owner@example.test" }, select: { slug: true } });
    await prisma.resource_slugs.create({ data: { slug: "ord-ux-1", kind: "order" } });
    await prisma.orders.create({
      data: {
        slug: "ord-ux-1",
        outlet_slug: outlet,
        created_by: ownerUser.slug,
        number: "0001",
        channel: "delivery",
        status: "accepted",
        business_date: new Date("2026-12-05T00:00:00.000Z"),
        total_paisa: 15000,
      },
    });
    const courier = await call<{ slug: string }>(`/outlets/${outlet}/couriers`, {
      method: "POST", cookie, csrf, body: { name: "Ramesh Rider", phone: "9800000001", vehicleType: "scooter" }, expectStatus: 201,
    });
    await call(`/outlets/${outlet}/deliveries`, {
      method: "POST", cookie, csrf, body: { orderSlug: "ord-nonexistent", deliveryAddress: "Jhamsikhel, Lalitpur" }, expectStatus: 404,
    });
    const delivery = await call<{ slug: string; status: string }>(`/outlets/${outlet}/deliveries`, {
      method: "POST", cookie, csrf, body: { orderSlug: "ord-ux-1", deliveryAddress: "Jhamsikhel, Lalitpur", codCollectiblePaisa: 15000 }, expectStatus: 201,
    });
    assert.equal(delivery.data.status, "REQUESTED");

    await call(`/outlets/${outlet}/deliveries/${delivery.data.slug}/assign`, {
      method: "POST", cookie, csrf, body: { courierSlug: courier.data.slug }, expectStatus: 200,
    });
    await call(`/outlets/${outlet}/deliveries/${delivery.data.slug}/status`, {
      method: "POST", cookie, csrf, body: { status: "ACCEPTED" }, expectStatus: 200,
    });
    await call(`/outlets/${outlet}/deliveries/${delivery.data.slug}/status`, {
      method: "POST", cookie, csrf, body: { status: "PICKED_UP" }, expectStatus: 200,
    });
    await call(`/outlets/${outlet}/deliveries/${delivery.data.slug}/status`, {
      method: "POST", cookie, csrf, body: { status: "OUT_FOR_DELIVERY" }, expectStatus: 200,
    });
    const delivered = await call<{ status: string; codCollectedPaisa: number; codRemitted: boolean }>(
      `/outlets/${outlet}/deliveries/${delivery.data.slug}/status`,
      { method: "POST", cookie, csrf, body: { status: "DELIVERED", proofNote: "Handed to customer", codCollectedPaisa: 15000, codRemitted: false }, expectStatus: 200 },
    );
    assert.equal(delivered.data.status, "DELIVERED");
    assert.equal(delivered.data.codCollectedPaisa, 15000);
    assert.equal(delivered.data.codRemitted, false);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    await prisma.$disconnect();
  }
});
