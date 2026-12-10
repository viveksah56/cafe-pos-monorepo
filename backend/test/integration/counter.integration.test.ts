import { readEnvelope } from "../response-fixture.js";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { seedCounterFixtures } from "../../prisma/seeds/counter-fixtures.js";

const databaseUrl = process.env.AUTH_TEST_DATABASE_URL;
if (!databaseUrl) throw new Error("Set AUTH_TEST_DATABASE_URL to a migrated, disposable local cafe_pos_auth_test database");
const database = new URL(databaseUrl);
if (!["127.0.0.1", "localhost", "[::1]"].includes(database.hostname) || !/^\/cafe_pos_auth_test(?:_\d+)?$/.test(database.pathname)) {
  throw new Error("Use a disposable local cafe_pos_auth_test database");
}

const origin = "http://127.0.0.1:5173";
Object.assign(process.env, { DATABASE_URL: databaseUrl, PUBLIC_ORIGIN: origin, NODE_ENV: "test", PAYMENT_ENCRYPTION_KEY: Buffer.alloc(32, 43).toString("base64url"), AUTH_TOKEN_SECRET: Buffer.alloc(32, 42).toString("base64url") });
const { createApp } = await import("@/app");
const { prisma } = await import("../../src/infrastructure/database/client.js");
const { hashPassword } = await import("@/modules/auth/services/password");
const { rolePresets } = await import("@/modules/access-control/services/roles");

const business = "business-counter-test";
const patan = "outlet-counter-patan";
const thamel = "outlet-counter-thamel";
const password = "CounterFixturePassword!1";
const userRoles = { cashier: "role-cashier", barista: "role-kitchen", expeditor: "role-expeditor", manager: "role-shift-manager", admin: "role-outlet-admin", server: "role-server", stock: "role-stock-clerk", finance: "role-finance", owner: "role-owner" };

async function seed() {
  assert.equal(await prisma.businesses.count(), 0, "Use an empty, migrated test database");
  const outlets = [{ slug: patan, name: "Patan" }, { slug: thamel, name: "Thamel" }];
  const users = Object.entries(userRoles).map(([alias, role_slug]) => ({
    slug: "user-demo-" + alias, email: alias + "@example.test", role_slug, name: alias, business_slug: business,
  }));
  const password_hash = await hashPassword(password);
  await prisma.$transaction(async (tx) => {
    await tx.resource_slugs.createMany({
      data: [
        { slug: business, kind: "business" },
        ...outlets.map(({ slug }) => ({ slug, kind: "outlet" })),
        ...users.map(({ slug }) => ({ slug, kind: "user" })),
        ...Object.keys(rolePresets).map((slug) => ({ slug, kind: "role" })),
      ]
    });
    await tx.roles.createMany({ data: Object.entries(rolePresets).map(([slug, label]) => ({ slug, label })) });
    await tx.businesses.create({ data: { slug: business, name: "Counter test" } });
    await tx.outlets.createMany({ data: outlets.map((outlet) => ({ ...outlet, business_slug: business })) });
    await tx.users.createMany({ data: users.map((user) => ({ ...user, password_hash })) });
    await tx.outlet_memberships.createMany({ data: users.map(({ slug }) => ({ user_slug: slug, outlet_slug: patan })) });
    await seedCounterFixtures(tx, outlets);
  });
}

test("café operations, split billing, tenders, refunds, and settlement stay consistent", async (t) => {
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = "http://127.0.0.1:" + address.port + "/api/v2";
  const outlet = "/outlets/" + patan;

  type Actor = { cookie: string; csrf: string };
  async function call<T>(path: string, status: number, actor?: Actor, body?: unknown, command?: string, method = body ? "POST" : "GET") {
    const headers = new Headers({ Origin: origin });
    if (actor) {
      headers.set("Cookie", actor.cookie);
      headers.set("X-CSRF-Token", actor.csrf);
    }
    if (command) headers.set("Idempotency-Key", command);
    if (body) headers.set("Content-Type", "application/json");
    const response = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const payload = await readEnvelope<T>(response);
    assert.equal(response.status, status, path + " " + (payload.code ?? ""));
    return { data: payload.data, code: payload.code, response };
  }
  async function login(alias: string): Promise<Actor> {
    const { data, response } = await call<{ csrfToken: string }>("/auth/login", 200, undefined, { identifier: alias + "@example.test", password });
    return { cookie: response.headers.get("set-cookie")!.split(";", 1)[0]!, csrf: data.csrfToken };
  }

  type Drawer = { slug: string; version: number; expectedPaisa: number; status: string; variancePaisa: number };
  type Receipt = { slug: string; orderSlug: string; totalPaisa: number; changePaisa: number; currency: string };
  type Ticket = { slug: string; version: number; status: string; items: { name: string; quantity: number; notes: string | null }[] };

  try {
    await seed();
    const cashier = await login("cashier");
    const barista = await login("barista");
    const expo = await login("expeditor");
    const manager = await login("manager");
    const admin = await login("admin");
    const menuPath = outlet + "/counter/menu";
    const { data: menu } = await call<{ slug: string }[]>(menuPath, 200, cashier);
    assert.equal(menu.length, 6);
    await call("/outlets/" + thamel + "/counter/menu", 404, cashier);
    const scone = { name: "Scone", category: "Bakery", stationSlug: "station-kitchen-patan", basePricePaisa: 16000 };
    await call(menuPath, 403, cashier, scone, "counter-menu-denied");
    await call(menuPath, 404, admin, { ...scone, stationSlug: "station-kitchen-thamel" }, "counter-menu-denied-station");
    const { data: product } = await call<{ slug: string }>(menuPath, 201, admin, scone, "counter-menu-create");
    await call(menuPath + "/" + product.slug, 200, manager, { available: false }, "counter-menu-sold-out", "PATCH");
    const { data: visible } = await call<{ slug: string }[]>(menuPath, 200, cashier);
    assert.equal(visible.some((item) => item.slug === product.slug), false);
    await call(menuPath + "?includeUnavailable=true", 403, cashier);
    const { data: managed } = await call<{ slug: string; available: boolean }[]>(menuPath + "?includeUnavailable=true", 200, admin);
    assert.equal(managed.find((item) => item.slug === product.slug)?.available, false);

    const { data: drawer } = await call<Drawer>(outlet + "/counter/registers/register-main-patan/open", 201, cashier,
      { openingFloatPaisa: 100000 }, "counter-open-one");
    await call(outlet + "/counter/registers/register-main-patan/open", 409, cashier, { openingFloatPaisa: 1 }, "counter-open-two");

    const sale = {
      drawerSlug: drawer.slug, expectedTotalPaisa: 92000, tenderedPaisa: 100000, items: [
        { productSlug: "product-latte-patan", variantSlug: "variant-latte-large-patan", modifierOptionSlugs: ["option-latte-oat-patan"], quantity: 2, notes: "Extra hot" },
        { productSlug: "product-toast-patan", quantity: 1 },
      ]
    };
    await call(outlet + "/counter/sales", 409, cashier, { ...sale, expectedTotalPaisa: 1 }, "counter-stale-price");
    await call(outlet + "/counter/sales", 400, cashier, { ...sale, tenderedPaisa: 1 }, "counter-short-tender");
    const [first, retry] = await Promise.all([
      call<Receipt>(outlet + "/counter/sales", 201, cashier, sale, "counter-sale-one"),
      call<Receipt>(outlet + "/counter/sales", 201, cashier, sale, "counter-sale-one"),
    ]);
    assert.deepEqual(first.data, retry.data);
    assert.equal(first.data.totalPaisa, 92000);
    assert.equal(first.data.changePaisa, 8000);
    assert.equal(await prisma.invoices.count(), 1);
    assert.equal(await prisma.tickets.count(), 2);
    await call(outlet + "/counter/sales", 409, cashier, { ...sale, tenderedPaisa: 110000 }, "counter-sale-one");
    const reloaded = await call<Receipt>(outlet + "/counter/receipts/" + first.data.slug, 200, cashier);
    assert.equal(first.data.currency, "NPR");
    assert.equal(reloaded.data.currency, "NPR");
    assert.deepEqual(reloaded.data, first.data);

    const { data: stations } = await call<{ slug: string }[]>(outlet + "/prep/stations", 200, barista);
    assert.deepEqual(stations.map((station) => station.slug), ["station-bar-patan"]);
    await call(outlet + "/prep/stations/station-kitchen-patan/tickets", 404, barista);
    const [bar] = (await call<Ticket[]>(outlet + "/prep/stations/station-bar-patan/tickets", 200, barista)).data;
    const [kitchen] = (await call<Ticket[]>(outlet + "/prep/stations/station-kitchen-patan/tickets", 200, expo)).data;
    assert.ok(bar && kitchen);
    assert.deepEqual(bar.items.map(({ name, quantity, notes }) => ({ name, quantity, notes })), [{ name: "Café Latte", quantity: 2, notes: "Extra hot" }]);
    assert.deepEqual(kitchen.items.map(({ name }) => name), ["Mushroom Toast"]);
    for (const [ticket, preparer] of [[bar, barista], [kitchen, expo]] as const) {
      const prefix = outlet + "/prep/tickets/" + ticket.slug + "/advance";
      const started = await call<Ticket>(prefix, 200, preparer, { expectedVersion: ticket.version, action: "start" }, "counter-start-ticket");
      await call(prefix, 409, preparer, { expectedVersion: ticket.version, action: "mark_ready" }, "counter-stale-ticket");
      const ready = await call<Ticket>(prefix, 200, preparer, { expectedVersion: started.data.version, action: "mark_ready" }, "counter-ready-ticket");
      if (ticket === bar) await call(prefix, 403, barista, { expectedVersion: ready.data.version, action: "handoff" }, "counter-no-handoff");
      await call(prefix, 200, expo, { expectedVersion: ready.data.version, action: "handoff" }, "counter-handoff-" + ticket.slug);
    }
    assert.equal((await prisma.orders.findUniqueOrThrow({ where: { slug: first.data.orderSlug } })).status, "handed_over");

    const { data: registers } = await call<{ drawer: Drawer }[]>(outlet + "/counter/registers", 200, cashier);
    const active = registers[0]?.drawer;
    assert.ok(active);
    assert.equal(active.expectedPaisa, 192000);
    const close = outlet + "/counter/drawers/" + drawer.slug + "/close";
    await call(close, 409, cashier, { expectedVersion: drawer.version, countedPaisa: 192000 }, "counter-stale-close");
    const review = await call<Drawer>(close, 200, cashier, { expectedVersion: active.version, countedPaisa: 191000, reason: "Cash count difference" }, "counter-review-close");
    assert.equal(review.data.status, "review");
    assert.equal(review.data.variancePaisa, -1000);
    await call(outlet + "/counter/sales", 409, cashier, sale, "counter-sale-under-review");
    const closed = await call<Drawer>(close, 200, manager, { expectedVersion: review.data.version, countedPaisa: 191000 }, "counter-approved-close");
    assert.equal(closed.data.status, "closed");
    assert.equal(closed.data.expectedPaisa, 192000);

    const serverActor = await login("server");
    const stockActor = await login("stock");
    const finance = await login("finance");
    const stockPath = outlet + "/inventory/items";
    const { data: [beans] } = await call<{ slug: string; quantity: number; version: number }[]>(stockPath, 200, stockActor);
    assert.ok(beans);
    assert.equal(beans.quantity, 4964);
    await call(stockPath + "/" + beans.slug + "/movements", 403, cashier,
      { expectedVersion: beans.version, action: "waste", quantity: 4, reason: "Test waste" }, "ops-denied-waste");
    const waste = await call<{ quantity: number }>(stockPath + "/" + beans.slug + "/movements", 201, stockActor,
      { expectedVersion: beans.version, action: "waste", quantity: 4, reason: "Test waste" }, "ops-waste-beans");
    assert.equal(waste.data.quantity, 4960);

    const nextDrawer = (await call<Drawer>(outlet + "/counter/registers/register-main-patan/open", 201, cashier,
      { openingFloatPaisa: 100000 }, "ops-open-float")).data;
    const held = (await call<{ slug: string }>(outlet + "/counter/holds", 201, cashier,
      { name: "Window takeaway", items: [{ productSlug: "product-latte-patan", quantity: 1 }] }, "ops-hold-save")).data;
    const list = await call<{ slug: string }[]>(outlet + "/counter/holds", 200, cashier);
    assert.deepEqual(list.data.map(({ slug }) => slug), [held.slug]);
    const resumed = (await call<Receipt>(outlet + "/counter/sales", 201, cashier, {
      drawerSlug: nextDrawer.slug, heldOrderSlug: held.slug, channel: "takeaway", items: [{ productSlug: "product-latte-patan", quantity: 1 }],
      expectedTotalPaisa: 22000, tenderedPaisa: 25000,
    }, "ops-hold-sale")).data;
    assert.equal((await prisma.orders.findUniqueOrThrow({ where: { slug: resumed.orderSlug } })).channel, "takeaway");
    await call(outlet + "/counter/sales", 409, cashier, {
      drawerSlug: nextDrawer.slug, heldOrderSlug: held.slug, channel: "takeaway", items: [{ productSlug: "product-latte-patan", quantity: 1 }],
      expectedTotalPaisa: 22000, tenderedPaisa: 25000,
    }, "ops-hold-duplicate");
    const { data: [opened] } = await call<{ drawer: Drawer }[]>(outlet + "/counter/registers", 200, cashier);
    assert.ok(opened);
    const adjustment = await call<{ expectedPaisa: number }>(outlet + "/counter/drawers/" + nextDrawer.slug + "/movements", 201, cashier,
      { expectedVersion: opened.drawer.version, direction: "out", amountPaisa: 2000, reason: "Petty cash" }, "ops-cash-out");
    assert.equal(adjustment.data.expectedPaisa, 120000);
    const refundBody = { drawerSlug: nextDrawer.slug, expectedVersion: opened.drawer.version + 1, reason: "Returned order" };
    const refundPath = outlet + "/counter/receipts/" + resumed.slug + "/refund";
    await call(refundPath, 403, cashier, refundBody, "ops-refund-denied");
    await call(refundPath, 201, manager, refundBody, "ops-cash-refund");
    await call(refundPath, 409, manager, refundBody, "ops-cash-refund-again");
    const { data: matches } = await call<{ slug: string; refunded: boolean }[]>(outlet + "/counter/receipts?q=" + encodeURIComponent("C-" + patan), 200, cashier);
    assert.ok(matches.some(({ slug, refunded }) => slug === resumed.slug && refunded));

    const tablePath = outlet + "/floor/tables/table-patan-1";
    const slot = Date.now() + 60_000;
    const bookingInput = {
      tableSlug: "table-patan-1", guestName: "Test Walk-in", partySize: 2,
      startsAt: new Date(slot).toISOString(), endsAt: new Date(slot + 3600_000).toISOString()
    };
    const booking = (await call<{ slug: string }>(outlet + "/floor/reservations", 201, manager, bookingInput, "ops-book-table")).data;
    await call(outlet + "/floor/reservations", 409, manager, bookingInput, "ops-book-overlap");
    await call(tablePath + "/seat", 200, serverActor, { expectedVersion: 1, partySize: 2, reservationSlug: booking.slug }, "ops-seat-booking");
    const roundInput = { expectedTableVersion: 2, expectedTotalPaisa: 12000, items: [{ productSlug: "product-espresso-patan", quantity: 1 }] };
    const cancelledRound = (await call<{ slug: string }>(tablePath + "/orders", 201, serverActor, roundInput, "ops-send-void-round")).data;
    await call(outlet + "/floor/orders/" + cancelledRound.slug + "/void", 200, manager, { reason: "Guest changed their mind" }, "ops-void-round");
    assert.equal((await prisma.stock_items.findUniqueOrThrow({ where: { slug: beans.slug } })).quantity, 4942);
    const paidRound = (await call<{ slug: string }>(tablePath + "/orders", 201, serverActor,
      { ...roundInput, expectedTableVersion: 3 }, "ops-send-paid-round")).data;
    await call(tablePath + "/release", 409, serverActor, { expectedVersion: 4 }, "ops-unpaid-release");
    await call(outlet + "/floor/orders/" + paidRound.slug + "/pay", 201, cashier,
      { drawerSlug: nextDrawer.slug, tenderedPaisa: 12000 }, "ops-pay-round");
    await call(outlet + "/floor/orders/" + paidRound.slug + "/pay", 409, cashier,
      { drawerSlug: nextDrawer.slug, tenderedPaisa: 12000 }, "ops-paid-round-again");
    await call(tablePath + "/release", 200, serverActor, { expectedVersion: 4 }, "ops-release-table");
    await call(tablePath + "/seat", 200, serverActor, { expectedVersion: 5, partySize: 2 }, "ops-guest-seat");
    const { data: menuLink } = await call<{ token: string }>(tablePath + "/menu-link", 201, serverActor,
      { expectedVersion: 6 }, "ops-guest-link");
    const { data: sameLink } = await call<{ token: string }>(tablePath + "/menu-link", 201, serverActor,
      { expectedVersion: 6 }, "ops-guest-link");
    assert.equal(menuLink.token, sameLink.token);
    async function guestCall<T>(path: string, token: string, status: number, body?: unknown) {
      const response = await fetch(base + "/guest/table" + path, {
        headers: { Authorization: "Bearer " + token, Origin: origin, "Content-Type": "application/json", "Idempotency-Key": "ops-guest-submit" },
        method: body ? "POST" : "GET", body: body ? JSON.stringify(body) : undefined,
      });
      assert.equal(response.status, status, path);
      return (await response.json() as { data: T }).data;
    }
    const books = await guestCall<{ tableName: string }>("/menu", menuLink.token, 200);
    assert.equal(books.tableName, "Table 1");
    const guestDraft = { expectedTotalPaisa: 12000, items: [{ productSlug: "product-espresso-patan", quantity: 1 }] };
    const guestOrder = await guestCall<{ trackingToken: string }>("/orders", menuLink.token, 201, guestDraft);
    const repeated = await guestCall<{ trackingToken: string }>("/orders", menuLink.token, 201, guestDraft);
    assert.equal(guestOrder.trackingToken, repeated.trackingToken);
    await guestCall("/tracking", menuLink.token, 404);
    const guests = (await call<{ slug: string }[]>(outlet + "/floor/guest-orders", 200, serverActor)).data;
    assert.equal(guests.length, 1);
    const guestSlug = guests[0]!.slug;
    await call(outlet + "/floor/guest-orders/" + guestSlug + "/resolve", 200, serverActor, { action: "accept" }, "ops-guest-accept");
    const tracking = await guestCall<{ orderNumber: string; status: string }>("/tracking", guestOrder.trackingToken, 200);
    assert.ok(tracking.orderNumber);
    assert.equal(tracking.status, "accepted");

    const guestLinked = await prisma.guest_orders.findUniqueOrThrow({ where: { slug: guestSlug }, select: { order_slug: true } });
    const matchingTicket = await prisma.tickets.findFirstOrThrow({ where: { order_slug: guestLinked.order_slug! } });
    const guestOrderPath = outlet + "/prep/expo/" + guestLinked.order_slug + "/handoff";
    await call(guestOrderPath, 409, expo, { tickets: [{ slug: matchingTicket.slug, version: matchingTicket.version }] }, "ops-expo-not-ready");
    const ticketPath = outlet + "/prep/tickets/" + matchingTicket.slug + "/advance";
    await call(ticketPath, 200, barista, { expectedVersion: matchingTicket.version, action: "start" }, "ops-expo-start");
    await call(ticketPath, 200, barista, { expectedVersion: matchingTicket.version + 1, action: "mark_ready" }, "ops-expo-ready");
    const queue = (await call<{ slug: string; ready: boolean }[]>(outlet + "/prep/expo", 200, expo)).data;
    assert.ok(queue.some(({ slug, ready }) => slug === guestLinked.order_slug && ready));
    await call(guestOrderPath, 200, expo, { tickets: [{ slug: matchingTicket.slug, version: matchingTicket.version + 2 }] }, "ops-expo-handoff");
    assert.equal((await guestCall<{ status: string }>("/tracking", guestOrder.trackingToken, 200)).status, "handed_over");

    const owner = await login("owner");
    const register = (await call<{ slug: string }>(outlet + "/equipment/registers", 201, admin, { name: "Patio counter" }, "ops-register-create")).data;
    await call(outlet + "/equipment/registers/" + register.slug, 200, admin, { name: "Terrace counter" }, "ops-register-rename", "PATCH");
    assert.ok((await call<{ name: string }[]>(outlet + "/equipment/registers", 200, admin)).data.some(({ name }) => name === "Terrace counter"));
    await call(outlet + "/equipment/registers", 403, cashier);
    const supplier = (await call<{ slug: string }>(outlet + "/purchasing/suppliers", 201, owner, { name: "Test roaster" }, "ops-supplier")).data;
    const purchase = (await call<{ slug: string }>(outlet + "/purchasing/orders", 201, stockActor, {
      supplierSlug: supplier.slug, lines: [{ stockSlug: beans.slug, quantity: 100, costPaisa: 20 }],
    }, "ops-purchase-draft")).data;
    const purchasePath = outlet + "/purchasing/orders/" + purchase.slug + "/advance";
    await call(purchasePath, 409, stockActor, { expectedVersion: 1, action: "receive" }, "ops-early-receive");
    await call(purchasePath, 200, manager, { expectedVersion: 1, action: "approve" }, "ops-purchase-approve");
    const beforeReceive = (await prisma.stock_items.findUniqueOrThrow({ where: { slug: beans.slug } })).quantity;
    const partialReceipt = { expectedVersion: 2, action: "receive", lines: [{ stockSlug: beans.slug, quantity: 40 }] };
    const receiptCommand = await call<{ status: string; version: number }>(purchasePath, 200, stockActor, partialReceipt, "ops-partial-receive");
    assert.deepEqual([receiptCommand.data.status, receiptCommand.data.version], ["approved", 3]);
    assert.deepEqual((await call(purchasePath, 200, stockActor, partialReceipt, "ops-partial-receive")).data, receiptCommand.data);
    assert.equal((await prisma.stock_items.findUniqueOrThrow({ where: { slug: beans.slug } })).quantity, beforeReceive + 40);
    assert.equal((await prisma.purchase_lines.findFirstOrThrow({ where: { purchase_slug: purchase.slug } })).received_quantity, 40);
    await call(purchasePath, 409, stockActor, { ...partialReceipt, expectedVersion: 3, lines: [{ stockSlug: beans.slug, quantity: 61 }] }, "ops-over-receive");
    const finalReceipt = await call<{ status: string }>(purchasePath, 200, stockActor, { expectedVersion: 3, action: "receive" }, "ops-purchase-receive");
    assert.equal(finalReceipt.data.status, "received");
    await call(purchasePath, 409, stockActor, { expectedVersion: 3, action: "receive" }, "ops-double-receive");
    assert.equal((await prisma.stock_items.findUniqueOrThrow({ where: { slug: beans.slug } })).quantity, beforeReceive + 100);

    const secondOutlet = "/outlets/" + thamel;
    const transferInput = { sourceSlug: beans.slug, destinationSlug: "stock-coffee-beans-thamel", quantity: 40 };
    await call(outlet + "/inventory/transfers", 404, stockActor, transferInput, "ops-transfer-denied");
    const transfer = (await call<{ slug: string }>(outlet + "/inventory/transfers", 201, owner, transferInput, "ops-transfer-draft")).data;
    await call(outlet + "/inventory/transfers/" + transfer.slug + "/advance", 200, stockActor,
      { expectedVersion: 1, action: "dispatch" }, "ops-transfer-dispatch");
    assert.equal((await prisma.stock_items.findUniqueOrThrow({ where: { slug: beans.slug } })).quantity, beforeReceive + 60);
    assert.equal((await prisma.stock_items.findUniqueOrThrow({ where: { slug: transferInput.destinationSlug } })).quantity, 5000);
    await call(secondOutlet + "/inventory/transfers/" + transfer.slug + "/advance", 200, owner,
      { expectedVersion: 2, action: "receive" }, "ops-transfer-receive");
    assert.equal((await prisma.stock_items.findUniqueOrThrow({ where: { slug: transferInput.destinationSlug } })).quantity, 5040);

    const currentDate = (await prisma.drawers.findUniqueOrThrow({ where: { slug: nextDrawer.slug } })).business_date.toISOString().slice(0, 10);
    const { data: [daily] } = await call<{ grossPaisa: number; refundPaisa: number; netPaisa: number }[]>(
      outlet + "/reports/sales?from=" + currentDate + "&to=" + currentDate, 200, finance);
    assert.deepEqual({ gross: daily?.grossPaisa, refunds: daily?.refundPaisa, net: daily?.netPaisa }, { gross: 126000, refunds: 22000, net: 104000 });

    const advanced = outlet + "/billing";
    const counterOrder = {
      expectedSubtotalPaisa: 68000, discountPaisa: 1001, chargePaisa: 101, reason: "Supervisor adjustment",
      items: [{ productSlug: "product-sandwich-patan", quantity: 2 }],
      groups: [[{ itemIndex: 0, quantity: 1 }], [{ itemIndex: 0, quantity: 1 }]],
    };
    await call(advanced + "/counter-orders", 403, cashier, counterOrder, "billing-denied-adjustment");
    await call(advanced + "/counter-orders", 400, owner, { ...counterOrder, groups: [[{ itemIndex: 0, quantity: 1 }]] }, "billing-missing-item");
    const openedBilling = (await call<{ orderSlug: string; billSlugs: [string, string] }>(advanced + "/counter-orders", 201, owner, counterOrder, "billing-open")).data;
    const reopened = (await call<typeof openedBilling>(advanced + "/counter-orders", 201, owner, counterOrder, "billing-open")).data;
    assert.deepEqual(reopened, openedBilling);
    const [a, b] = openedBilling.billSlugs.map((slug) => advanced + "/bills/" + slug) as [string, string];
    type Bill = { version: number; totalPaisa: number; discountPaisa: number; chargePaisa: number; availablePaisa: number; remainingPaisa: number };
    const firstBill = (await call<Bill>(a, 200, cashier)).data;
    const secondBill = (await call<Bill>(b, 200, cashier)).data;
    assert.equal(firstBill.discountPaisa + secondBill.discountPaisa, 1001);
    assert.equal(firstBill.chargePaisa + secondBill.chargePaisa, 101);
    assert.equal(firstBill.totalPaisa + secondBill.totalPaisa, 67100);
    const compactBills = (await call<Array<Bill & { items?: unknown; tenders?: unknown }>>(
      advanced + "/bills?compact=true&orderSlug=" + openedBilling.orderSlug, 200, cashier,
    )).data;
    assert.deepEqual(compactBills.map(({ totalPaisa }) => totalPaisa), [firstBill.totalPaisa, secondBill.totalPaisa]);
    assert.ok(compactBills.every((bill) => !("items" in bill) && !("tenders" in bill)));
    await call("/outlets/" + thamel + "/billing/bills/" + openedBilling.billSlugs[0], 404, owner);
    await call(a + "/receipt", 409, cashier, { expectedVersion: firstBill.version }, "billing-too-early");
    const initialDrawer = (await prisma.drawers.findUniqueOrThrow({ where: { slug: nextDrawer.slug } })).version;
    const cash = { method: "cash", expectedVersion: firstBill.version, amountPaisa: 15000, drawerSlug: nextDrawer.slug, receivedPaisa: 15000 };
    const [paidCash, replayCash] = await Promise.all([
      call<{ tenderSlug: string; bill: Bill }>(a + "/tenders", 201, cashier, cash, "billing-cash-one"),
      call<{ tenderSlug: string; bill: Bill }>(a + "/tenders", 201, cashier, cash, "billing-cash-one"),
    ]);
    assert.equal(paidCash.data.tenderSlug, replayCash.data.tenderSlug);
    assert.equal(paidCash.data.bill.remainingPaisa, firstBill.totalPaisa - 15000);
    assert.equal((await prisma.drawers.findUniqueOrThrow({ where: { slug: nextDrawer.slug } })).version, initialDrawer + 1);
    await call(a + "/tenders", 409, cashier, cash, "billing-stale-version");
    await call(a + "/tenders", 409, cashier, { method: "card_terminal", expectedVersion: paidCash.data.bill.version, amountPaisa: 999999, reference: "oversized" }, "billing-overpay");
    const card = (await call<{ tenderSlug: string; bill: Bill }>(a + "/tenders", 201, cashier, {
      method: "card_terminal", expectedVersion: paidCash.data.bill.version, amountPaisa: paidCash.data.bill.remainingPaisa, reference: "terminal-payout-001",
    }, "billing-card-terminal")).data;
    const issued = (await call<Receipt & { items: { quantity: number }[]; discountPaisa: number }>(a + "/receipt", 201, cashier,
      { expectedVersion: card.bill.version }, "billing-issue")).data;
    assert.equal(issued.items[0]?.quantity, 1);
    assert.equal(issued.discountPaisa, firstBill.discountPaisa);
    const partial = { amountPaisa: 3000, tenderSlug: paidCash.data.tenderSlug, drawerSlug: nextDrawer.slug, expectedDrawerVersion: initialDrawer + 1, reason: "Cash adjustment" };
    await call(advanced + "/receipts/" + issued.slug + "/refunds", 403, cashier, partial, "billing-cashier-refund-denied");
    await call(advanced + "/receipts/" + issued.slug + "/refunds", 201, manager, partial, "billing-cash-refund");
    await call(advanced + "/receipts/" + issued.slug + "/refunds", 409, manager,
      { ...partial, amountPaisa: 12001, expectedDrawerVersion: initialDrawer + 2 }, "billing-over-refund");
    const externalRefund = (await call<{ slug: string }>(advanced + "/receipts/" + issued.slug + "/refunds", 201, manager, {
      amountPaisa: 1000, tenderSlug: card.tenderSlug, reference: "external-refund-001", reason: "Terminal partial refund",
    }, "billing-terminal-refund")).data;
    const refundState = (await call<{ refundedPaisa: number; refunded: boolean }>(outlet + "/counter/receipts/" + issued.slug, 200, cashier)).data;
    assert.deepEqual({ amount: refundState.refundedPaisa, full: refundState.refunded }, { amount: 4000, full: false });

    const settlement = {
      method: "card_terminal", settlementDate: currentDate, depositReference: "card-deposit-001",
      tenderSlugs: [card.tenderSlug], refundSlugs: [externalRefund.slug], feePaisa: 250, netPaisa: firstBill.totalPaisa - 15000 - 1000 - 250
    };
    await call(advanced + "/settlements", 400, finance, { ...settlement, netPaisa: 1 }, "billing-settle-does-not-match");
    await call(advanced + "/settlements", 201, finance, settlement, "billing-settle-matches");
    await call(advanced + "/settlements", 409, finance, { ...settlement, depositReference: "dupe" }, "billing-settle-twice");

    const localFetch = fetch;
    let providerStatus = "PENDING";
    let khaltiStarts = 0;
    let khaltiLookups = 0;
    let khaltiAmount = 0;
    let khaltiExpired = false;
    let initiateFailure: "timeout" | "lost" | "malformed" | null = null;
    let khaltiTransaction = "fixture-transaction";
    let wrongMerchant = false;
    t.mock.method(globalThis, "fetch", async (url: URL | string, init?: RequestInit) => {
      if (url instanceof URL && url.hostname === "rc.esewa.com.np") {
        const uuid = url.searchParams.get("transaction_uuid");
        return Response.json({
          status: providerStatus, transaction_uuid: uuid, product_code: wrongMerchant ? "OTHER-MERCHANT" : "EPAYTEST", ref_id: providerStatus === "COMPLETE" ? "test-provider-one" : null,
          total_amount: providerStatus === "AMOUNT_MISMATCH" ? "0.50" : url.searchParams.get("total_amount"),
        });
      }
      if (String(url) === "https://dev.khalti.com/api/v2/epayment/initiate/") {
        khaltiStarts++;
        khaltiAmount = (JSON.parse(String(init?.body)) as { amount: number }).amount;
        await new Promise((resolve) => setTimeout(resolve, 30));
        if (initiateFailure === "timeout") throw new DOMException("Fixture timeout", "TimeoutError");
        if (initiateFailure === "lost") throw new TypeError("Fixture connection dropped after provider accepted the request");
        if (initiateFailure === "malformed") return Response.json({ payment_url: "https://test-pay.khalti.com/fixture" });
        return Response.json({
          pidx: "fixture-pidx-" + khaltiStarts,
          payment_url: "https://test-pay.khalti.com/fixture",
          expires_in: 1800,
        });
      }
      if (String(url) === "https://dev.khalti.com/api/v2/epayment/lookup/") {
        khaltiLookups++;
        return Response.json({
          pidx: (JSON.parse(String(init?.body)) as { pidx: string }).pidx,
          total_amount: khaltiAmount,
          status: khaltiExpired ? "Expired" : "Completed",
          transaction_id: khaltiExpired ? null : khaltiTransaction,
        }, { status: khaltiExpired ? 400 : 200 });
      }
      return localFetch(url, init);
    });

    const { sealCredential, credentialScope } = await import("@/modules/payments/credentials/credential.crypto");
    await prisma.outlet_payment_gateways.create({
      data: {
        slug: "gateway-counter-esewa", outlet_slug: patan, provider: "esewa", mode: "sandbox", enabled: true,
        merchant_id: "EPAYTEST", secret_key: sealCredential("fixture-signing-secret", credentialScope(patan, "esewa", "sandbox", "EPAYTEST")),
      }
    });
    const wallet = (await call<{ tenderSlug: string; bill: Bill }>(b + "/tenders", 201, cashier, {
      method: "esewa", amountPaisa: secondBill.totalPaisa, expectedVersion: secondBill.version,
    }, "billing-esewa-init")).data;
    assert.equal(wallet.bill.availablePaisa, 0);
    await call(b + "/receipt", 409, cashier, { expectedVersion: wallet.bill.version }, "billing-qr-pending");
    const walletPath = advanced + "/tenders/" + wallet.tenderSlug;
    await call(walletPath + "/checkout", 403, finance);
    const signed = (await call<{ action: string; fields: Record<string, string> }>(walletPath + "/esewa-form", 200, cashier)).data;
    assert.equal(new URL(signed.action).hostname, "rc-epay.esewa.com.np");
    const signedMessage = "total_amount=" + signed.fields.total_amount + ",transaction_uuid=" + wallet.tenderSlug + ",product_code=EPAYTEST";
    assert.equal(signed.fields.signature, createHmac("sha256", "fixture-signing-secret").update(signedMessage).digest("base64"));
    const checkout = (await call<{ paymentLink: { url: string; expiresAt: string } }>(walletPath + "/checkout", 200, cashier)).data;
    const publicUrl = new URL(checkout.paymentLink.url);
    assert.equal(publicUrl.origin, origin);
    assert.equal(publicUrl.pathname, "/pay");
    assert.equal(publicUrl.search, "");
    assert.ok(Date.parse(checkout.paymentLink.expiresAt) > Date.now());
    const token = publicUrl.hash.slice(1);
    const scan = (value: string) => fetch(base + "/payments/checkout", { headers: { Authorization: "Bearer " + value } });
    const scanResponse = await scan(token);
    assert.equal(scanResponse.status, 200);
    const publicData = (await scanResponse.json()).data;
    assert.equal(publicData.amountPaisa, secondBill.totalPaisa);
    assert.equal(publicData.mode, "sandbox");
    assert.deepEqual(publicData.fields, signed.fields);
    assert.equal(await scan(token).then(({ status }) => status), 200);
    assert.equal(await scan(token.replace(/.$/, token.endsWith("a") ? "b" : "a")).then(({ status }) => status), 404);
    assert.equal(await scan(token.replace(/\.\d{10}\./, ".1000000000.")).then(({ status }) => status), 404);
    assert.equal(await fetch(base + "/payments/checkout").then(({ status }) => status), 404);
    const pendingWallet = await call<{ state: string }>(walletPath + "/verify", 200, cashier, {}, "billing-esewa-pending");
    assert.equal(pendingWallet.data.state, "pending");
    assert.equal(pendingWallet.code, "PAYMENT_PENDING");
    providerStatus = "NOT_FOUND";
    assert.equal((await call<{ state: string }>(walletPath + "/verify", 200, cashier, {}, "billing-esewa-not-found")).data.state, "pending");
    providerStatus = "AMOUNT_MISMATCH";
    await call(walletPath + "/verify", 409, cashier, {}, "billing-esewa-mismatch");
    providerStatus = "COMPLETE";
    wrongMerchant = true;
    await call(walletPath + "/verify", 409, cashier, {}, "billing-esewa-wrong-merchant");
    wrongMerchant = false;
    assert.equal(await scan(token).then(({ status }) => status), 404, "review invalidates previously issued checkout links");
    assert.equal((await call<{ state: string }>(walletPath + "/verify", 200, cashier, {}, "billing-esewa-verified")).data.state, "confirmed");
    assert.equal(await scan(token).then(({ status }) => status), 404);
    await call(b + "/receipt", 201, cashier, { expectedVersion: wallet.bill.version + 1 }, "billing-second-receipt");
    assert.equal(await prisma.invoices.count({ where: { order_slug: openedBilling.orderSlug } }), 2);

    const fiscalDraft = {
      receiptSlug: issued.slug, sellerPan: "123456789", buyerPan: "", buyerName: "नेपाली ग्राहक / Walk-in",
      fiscalYear: "2083.084", documentNumber: "P-0001", documentDate: "2083.08.10",
      taxablePaisa: 0, vatPaisa: 0, exemptPaisa: issued.totalPaisa,
    };
    const blockedFiscal = await call(advanced + "/fiscal", 409, finance, fiscalDraft, "billing-fiscal-stage");
    assert.equal(blockedFiscal.code, "FISCAL_SNAPSHOT_REQUIRED");
    assert.equal(await prisma.fiscal_documents.count(), 0);
    const actorSlug = (await call<{ userSlug: string }>("/auth/session", 200, finance)).data.userSlug;
    // Read paths continue to serve fiscal documents saved before the safety gate.
    async function existingFiscal(slug: string, draft: typeof fiscalDraft & { refundSlug?: string }) {
      await prisma.resource_slugs.create({ data: { slug, kind: "fiscal" } });
      return prisma.fiscal_documents.create({
        data: {
          slug, outlet_slug: patan, invoice_slug: draft.receiptSlug, refund_slug: draft.refundSlug, created_by: actorSlug,
          seller_pan: draft.sellerPan, buyer_pan: draft.buyerPan, buyer_name: draft.buyerName,
          fiscal_year: draft.fiscalYear, document_number: draft.documentNumber, document_date: draft.documentDate,
          taxable_paisa: draft.taxablePaisa, vat_paisa: draft.vatPaisa, exempt_paisa: draft.exemptPaisa,
          kind: draft.refundSlug ? "credit_note" : "invoice",
        },
      });
    }
    const fiscal = await existingFiscal("fiscal-historical-invoice", fiscalDraft);
    const fiscalList = (await call<{ slug: string; exemptPaisa: number; submittedAt: string | null }[]>(advanced + "/fiscal", 200, finance)).data;
    assert.equal(fiscalList.find(({ slug }) => slug === fiscal.slug)?.exemptPaisa, fiscalDraft.exemptPaisa);
    assert.equal(fiscalList.find(({ slug }) => slug === fiscal.slug)?.submittedAt, null);
    type Preview = {
      integrity: string; cbms: { status: string }; kind: string; number: string; issuer: { pan: string }; buyer: { name: string; pan: string | null };
      totals: { totalPaisa: number }; receipt: { slug: string; totalPaisa: number };
      original: { number: string } | null; refund: { slug: string; amountPaisa: number } | null; referenceCode: string;
    };
    const previewPath = advanced + "/fiscal/" + fiscal.slug;
    const fiscalPreview = (await call<Preview>(previewPath, 200, finance)).data;
    assert.equal(fiscalPreview.number, fiscalDraft.documentNumber);
    assert.equal(fiscalPreview.integrity, "matched");
    assert.equal(fiscalPreview.issuer.pan, fiscalDraft.sellerPan);
    assert.deepEqual(fiscalPreview.buyer, { name: fiscalDraft.buyerName, pan: null });
    assert.equal(fiscalPreview.receipt.slug, issued.slug);
    assert.equal(fiscalPreview.totals.totalPaisa, issued.totalPaisa);
    assert.equal(fiscalPreview.referenceCode, "cafepos:fiscal:" + fiscal.slug);
    await call(previewPath, 403, cashier);
    await call("/outlets/" + thamel + "/billing/fiscal/" + fiscal.slug, 404, owner);
    await call(previewPath + "/pdf?format=letter", 400, finance);
    await call(previewPath + "/pdf", 403, cashier);
    for (const [format, width] of [["thermal", "226.77"], ["a4", "595.28"]]) {
      const response = await fetch(base + previewPath + "/pdf?format=" + format, { headers: { Cookie: finance.cookie, Origin: origin } });
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type") ?? "", /^application\/pdf/);
      assert.match(response.headers.get("content-disposition") ?? "", /attachment/);
      const pdf = Buffer.from(await response.arrayBuffer()).toString("latin1");
      assert.ok(pdf.startsWith("%PDF-"));
      assert.ok(pdf.includes("/MediaBox [0 0 " + width));
    }
    assert.equal((await call(advanced + "/fiscal/" + fiscal.slug + "/submit", 409, owner, {}, "billing-fiscal-disabled")).code, "FISCAL_SNAPSHOT_REQUIRED");
    const { cbmsPayload, sendCbms } = await import("@/modules/billing/fiscal/services/fiscal.service");
    const fiscalRow = await prisma.fiscal_documents.findUniqueOrThrow({ where: { slug: fiscal.slug } });
    const timing = { realtime: true, clientTime: new Date("2026-11-29T08:00:00Z") };
    const payload = cbmsPayload(fiscalRow, timing);
    assert.equal(payload.total_sales, issued.totalPaisa / 100);
    const code = await sendCbms("invoice", payload, { username: "fixture", password: "fixture" }, async (url, request) => {
      assert.equal(url, "https://cbapi.ird.gov.np/api/bill");
      assert.equal(JSON.parse(String(request?.body)).invoice_number, fiscalDraft.documentNumber);
      return new Response("200");
    });
    assert.equal(code, 200);
    const creditNote = {
      ...fiscalDraft, refundSlug: externalRefund.slug, documentNumber: "PC-0001", exemptPaisa: 1000,
    };
    await call(advanced + "/fiscal", 409, finance, creditNote, "billing-credit-pending-original");
    await prisma.fiscal_documents.update({ where: { slug: fiscal.slug }, data: { status: "acknowledged", cbms_code: 200 } });
    assert.equal((await call(advanced + "/fiscal", 409, finance, creditNote, "billing-credit-stage")).code, "FISCAL_SNAPSHOT_REQUIRED");
    const stagedCredit = await existingFiscal("fiscal-historical-credit", creditNote);
    const creditPreview = (await call<Preview>(advanced + "/fiscal/" + stagedCredit.slug, 200, finance)).data;
    assert.equal(creditPreview.kind, "credit_note");
    assert.equal(creditPreview.integrity, "matched");
    assert.equal(creditPreview.original?.number, fiscalDraft.documentNumber);
    assert.equal(creditPreview.refund?.slug, externalRefund.slug);
    assert.equal(creditPreview.refund?.amountPaisa, 1000);
    assert.equal(creditPreview.totals.totalPaisa, 1000);
    assert.equal(creditPreview.receipt.totalPaisa, issued.totalPaisa);
    const creditRow = await prisma.fiscal_documents.findUniqueOrThrow({ where: { slug: stagedCredit.slug } });
    const returnPayload = cbmsPayload(creditRow, timing, { number: fiscalDraft.documentNumber, reason: "Terminal partial refund" });
    assert.equal(returnPayload.total_sales, 10);
    const returnCode = await sendCbms("credit_note", returnPayload, { username: "fixture", password: "fixture" }, async (url, request) => {
      assert.equal(url, "https://cbapi.ird.gov.np/api/billreturn");
      const sent = JSON.parse(String(request?.body));
      assert.equal(sent.ref_invoice_number, fiscalDraft.documentNumber);
      assert.equal(sent.credit_note_number, creditNote.documentNumber);
      return new Response("200");
    });
    assert.equal(returnCode, 200);
    await prisma.fiscal_documents.update({
      where: { slug: stagedCredit.slug },
      data: { exempt_paisa: 1001, status: "acknowledged", cbms_code: 101 },
    });
    const mismatch = (await call<Preview>(advanced + "/fiscal/" + stagedCredit.slug, 200, finance)).data;
    assert.equal(mismatch.integrity, "requires_review");
    assert.equal(mismatch.cbms.status, "review");
    const blockedPdf = await call(advanced + "/fiscal/" + stagedCredit.slug + "/pdf", 409, finance);
    assert.equal(blockedPdf.code, "FISCAL_TOTAL_MISMATCH");
    await call("/outlets/" + thamel + "/billing/fiscal/" + stagedCredit.slug + "/pdf", 404, owner);
    const { data: drawerRows } = await call<{ drawer: Drawer | null }[]>(outlet + "/counter/registers", 200, cashier);
    assert.equal(drawerRows.find((row) => row.drawer?.slug === nextDrawer.slug)?.drawer?.expectedPaisa, 122000);
    const { data: [billingDaily] } = await call<{ grossPaisa: number; refundPaisa: number; netPaisa: number }[]>(
      outlet + "/reports/sales?from=" + currentDate + "&to=" + currentDate, 200, finance);
    assert.deepEqual({ gross: billingDaily?.grossPaisa, refunds: billingDaily?.refundPaisa, net: billingDaily?.netPaisa },
      { gross: 141000, refunds: 25000, net: 116000 });

    const summary = "/reports/outlet-summary?from=" + currentDate + "&to=" + currentDate;
    type Summary = {
      outletSlug: string; billedPaisa: number; cashPaisa: number; electronicPaisa: number;
      refundedPaisa: number; netCollectedPaisa: number; depositedPaisa: number
    };
    const summaryRows = (await call<Summary[]>(summary, 200, finance)).data;
    assert.equal(summaryRows.length, 1);
    const [patanSummary] = summaryRows;
    assert.deepEqual({
      outlet: patanSummary?.outletSlug, billed: patanSummary?.billedPaisa, cash: patanSummary?.cashPaisa,
      electronic: patanSummary?.electronicPaisa, refunds: patanSummary?.refundedPaisa, net: patanSummary?.netCollectedPaisa,
      deposited: patanSummary?.depositedPaisa,
    }, { outlet: patan, billed: 193100, cash: 141000, electronic: 52100, refunds: 26000, net: 167100, deposited: settlement.netPaisa });
    const ownerSummary = (await call<Summary[]>(summary, 200, owner)).data;
    assert.equal(ownerSummary.find((row) => row.outletSlug === thamel)?.netCollectedPaisa, 0);
    await call(summary, 403, cashier);
    const csv = await fetch(base + summary + "&export=csv", { headers: { Cookie: finance.cookie, Origin: origin } });
    assert.equal(csv.status, 200);
    assert.match(csv.headers.get("content-disposition") ?? "", /cafe-pos-outlet-summary\.csv/);
    assert.match(await csv.text(), /"Patan"/);

    type Dashboard = {
      sales: { todaySalesPaisa: number };
      executive: { tenders: { method: string; amountPaisa: number }[]; topItems: { name: string; quantity: number }[] };
      floor: { tables: unknown[] }; manager: { lowStockItems: unknown[] }; cashier: { openDrawers: number };
    };
    const dashboardUrl = "/dashboards/summary?outletSlug=" + patan;
    const dashboard = (await call<Dashboard>(dashboardUrl, 200, owner)).data;
    assert.equal(dashboard.sales.todaySalesPaisa, 193100);
    assert.equal(dashboard.executive.tenders.find(({ method }) => method === "cash")?.amountPaisa, 141000);
    assert.equal(dashboard.executive.tenders.find(({ method }) => method === "esewa")?.amountPaisa, secondBill.totalPaisa);
    assert.equal(dashboard.executive.topItems.find(({ name }) => name === "Grilled Chicken Sandwich")?.quantity, 2);
    const stationSummary = (await call<Dashboard>(dashboardUrl, 200, barista)).data;
    assert.deepEqual(stationSummary.executive.tenders, []);
    assert.deepEqual(stationSummary.floor.tables, []);
    assert.deepEqual(stationSummary.manager.lowStockItems, []);
    assert.equal(stationSummary.cashier.openDrawers, 0);
    await call("/dashboards/summary?outletSlug=" + thamel, 404, barista);
    const daybookPath = "/outlets/" + patan + "/counter/daybook";
    const daybook = (await call<{ businessDate: string; tenders: Record<string, string | number>[] }>(daybookPath, 200, owner)).data;
    assert.equal(daybook.businessDate, currentDate);
    const cashTotals = daybook.tenders.find(({ method }) => method === "cash");
    assert.equal(cashTotals?.confirmedPaisa, 141000);
    assert.equal(cashTotals?.refundedPaisa, 25000);
    assert.equal(cashTotals?.netPaisa, 116000);
    assert.equal(daybook.tenders.find(({ method }) => method === "esewa")?.confirmedPaisa, secondBill.totalPaisa);
    await call(daybookPath + "?date=not-a-date", 400, owner);
    await call(daybookPath, 403, barista);
    await call("/outlets/" + thamel + "/counter/daybook", 404, cashier);
    const latestDrawers = (await call<Drawer[]>(outlet + "/counter/drawers?registerSlug=register-main-patan", 200, cashier)).data;
    assert.equal(latestDrawers.length, 1);
    const hiddenDrawers = (await call<Drawer[]>(outlet + "/counter/drawers?registerSlug=register-main-thamel", 200, cashier)).data;
    assert.deepEqual(hiddenDrawers, []);
    const compact = (await call<{ stats?: unknown }[]>("/outlets?compact=true", 200, owner)).data;
    assert.equal(compact.length, 2);
    assert.equal(compact[0]?.stats, undefined);
    const kitchenOutlets = (await call<{ stats: { todaySalesPaisa: number; tables: number } }[]>("/outlets", 200, barista)).data;
    assert.equal(kitchenOutlets[0]?.stats.todaySalesPaisa, 0);
    assert.equal(kitchenOutlets[0]?.stats.tables, 0);

    const gatewayList = await fetch(base + advanced + "/gateways", { headers: { Cookie: admin.cookie, Origin: origin } });
    assert.equal(gatewayList.status, 200);
    const settings = await gatewayList.json() as { meta: { supportedProviders: string[] } };
    assert.deepEqual(settings.meta.supportedProviders, ["esewa", "khalti"]);
    await call(advanced + "/gateways/stripe", 501, admin,
      { enabled: true, mode: "sandbox", merchantId: "Fixture", secretKey: "fixture-unused" }, "gateway-unavailable", "PUT");

    const khaltiConfig = { enabled: true, mode: "sandbox", merchantId: "Fixture Khalti", secretKey: "fixture-encrypted-secret" };
    await call(advanced + "/gateways/khalti", 403, cashier, khaltiConfig, "gateway-denied", "PUT");
    await call(advanced + "/gateways/khalti", 400, admin, { ...khaltiConfig, secretKey: "x" }, "gateway-invalid", "PUT");
    const savedGateway = (await call<Record<string, unknown>>(advanced + "/gateways/khalti", 200, admin,
      khaltiConfig, "gateway-khalti-create", "PUT")).data;
    assert.equal(savedGateway.merchantId, khaltiConfig.merchantId);
    assert.ok(!JSON.stringify(savedGateway).includes(khaltiConfig.secretKey));
    const gatewayRow = await prisma.outlet_payment_gateways.findUniqueOrThrow({
      where: { outlet_slug_provider: { outlet_slug: patan, provider: "khalti" } },
    });
    assert.match(gatewayRow.secret_key, /^v1\./);

    const khaltiOrder = (await call<{ billSlugs: [string] }>(advanced + "/counter-orders", 201, cashier, {
      expectedSubtotalPaisa: 12000, items: [{ productSlug: "product-espresso-patan", quantity: 1 }],
    }, "khalti-test-order")).data;
    const khaltiBillPath = advanced + "/bills/" + khaltiOrder.billSlugs[0];
    const unpaid = (await call<Bill>(khaltiBillPath, 200, cashier)).data;
    const pendingKhalti = (await call<{ tenderSlug: string; bill: Bill }>(khaltiBillPath + "/tenders", 201, cashier, {
      method: "khalti", expectedVersion: unpaid.version, amountPaisa: unpaid.totalPaisa,
    }, "khalti-test-tender")).data;
    await call(advanced + "/gateways/khalti", 409, admin,
      { ...khaltiConfig, secretKey: "replacement-secret" }, "gateway-pending-block", "PUT");
    const khaltiPath = advanced + "/tenders/" + pendingKhalti.tenderSlug;
    await call(khaltiPath + "/checkout", 405, cashier);
    const startKhalti = (path = khaltiPath) => fetch(base + path + "/checkout", {
      method: "POST", headers: { Cookie: cashier.cookie, "X-CSRF-Token": cashier.csrf, Origin: origin },
    });
    const starts = await Promise.all([startKhalti(), startKhalti()]);
    assert.ok(starts.some((start) => start.status === 200));
    assert.ok(starts.every((start) => [200, 409].includes(start.status)));
    const cached = await startKhalti();
    assert.equal(cached.status, 200);
    assert.ok(Date.parse((await cached.json()).data.expiresAt) > Date.now());
    assert.equal(khaltiStarts, 1);
    await prisma.billing_tenders.update({
      where: { slug: pendingKhalti.tenderSlug },
      data: { checkout_expires_at: new Date(Date.now() - 60_000) },
    });
    const stale = await startKhalti();
    assert.equal(stale.status, 409);
    assert.equal((await readEnvelope(stale)).code, "CHECKOUT_EXPIRED");
    assert.equal(khaltiStarts, 1);
    khaltiExpired = true;
    await call(khaltiPath + "/verify", 400, cashier, {});
    assert.equal(khaltiLookups, 0);
    const expiredResult = await call<{ state: string }>(khaltiPath + "/verify", 200, cashier, {}, "khalti-verify-expired");
    assert.equal(expiredResult.data.state, "failed");
    assert.deepEqual((await call(khaltiPath + "/verify", 200, cashier, {}, "khalti-verify-expired")).data, expiredResult.data);
    assert.equal(khaltiLookups, 1);
    const released = (await call<Bill>(khaltiBillPath, 200, cashier)).data;
    assert.equal(released.availablePaisa, unpaid.totalPaisa);
    khaltiExpired = false;
    const replacement = (await call<{ tenderSlug: string }>(khaltiBillPath + "/tenders", 201, cashier, {
      method: "khalti", expectedVersion: released.version, amountPaisa: released.availablePaisa,
    }, "khalti-test-replacement")).data;
    const replacementPath = advanced + "/tenders/" + replacement.tenderSlug;
    assert.equal((await startKhalti(replacementPath)).status, 200);
    const conflict = await call(replacementPath + "/verify", 409, cashier, {}, "khalti-verify-expired");
    assert.equal(conflict.code, "IDEMPOTENCY_CONFLICT");
    assert.equal(khaltiLookups, 1);
    const verifiedKhalti = await call<{ state: string }>(replacementPath + "/verify", 200, cashier, {}, "khalti-test-verify");
    assert.equal(verifiedKhalti.data.state, "confirmed");
    assert.equal(verifiedKhalti.code, "PAYMENT_VERIFIED");
    assert.deepEqual((await call(replacementPath + "/verify", 200, cashier, {}, "khalti-test-verify")).data, verifiedKhalti.data);
    assert.equal(khaltiStarts, 2);
    assert.equal(khaltiLookups, 2);
    const paidKhalti = (await call<Bill>(khaltiBillPath, 200, cashier)).data;
    assert.equal(paidKhalti.remainingPaisa, 0);
    await call(khaltiBillPath + "/receipt", 201, cashier, { expectedVersion: paidKhalti.version }, "khalti-test-receipt");

    const schedules = outlet + "/fulfillment/scheduled";
    const delivery = {
      channel: "delivery", customerName: "Test pickup desk", contact: "555-0100", address: "Test address",
      scheduledAt: new Date(Date.now() + 3_600_000).toISOString(), expectedTotalPaisa: 12000,
      items: [{ productSlug: "product-espresso-patan", quantity: 1 }],
    };
    const orderCount = await prisma.orders.count();
    const beforeDispatch = await prisma.stock_items.findUniqueOrThrow({ where: { slug: beans.slug } });
    await call(schedules, 400, cashier, { ...delivery, address: undefined }, "schedule-no-address");
    const scheduledBooking = (await call<{ slug: string }>(schedules, 201, cashier, delivery, "schedule-book")).data;
    assert.deepEqual((await call(schedules, 201, cashier, delivery, "schedule-book")).data, scheduledBooking);
    assert.equal(await prisma.orders.count(), orderCount);
    assert.equal((await prisma.stock_items.findUniqueOrThrow({ where: { slug: beans.slug } })).quantity, beforeDispatch.quantity);
    const advance = "/fulfillment/scheduled/" + scheduledBooking.slug + "/advance";
    await call(secondOutlet + advance, 404, owner, { action: "dispatch", expectedVersion: 1 }, "schedule-wrong-outlet");
    const releases = await Promise.all([
      call(outlet + advance, 200, cashier, { action: "dispatch", expectedVersion: 1 }, "schedule-dispatch"),
      call(outlet + advance, 200, cashier, { action: "dispatch", expectedVersion: 1 }, "schedule-dispatch"),
    ]);
    assert.deepEqual(releases[0]?.data, releases[1]?.data);
    await call(outlet + advance, 409, cashier, { action: "dispatch", expectedVersion: 1 }, "schedule-stale-version");
    assert.equal(await prisma.orders.count(), orderCount + 1);
    const [record] = (await call<{ orderSlug: string; channel: string; readyForCompletion: boolean }[]>(schedules, 200, cashier)).data;
    assert.equal(record?.channel, "delivery");
    assert.equal(record?.readyForCompletion, false);
    assert.equal(await prisma.tickets.count({ where: { order_slug: record?.orderSlug } }), 1);
    assert.equal((await prisma.stock_items.findUniqueOrThrow({ where: { slug: beans.slug } })).quantity, beforeDispatch.quantity - 18);
    await call(outlet + advance, 409, owner, { action: "complete", expectedVersion: 2 }, "schedule-not-ready");

    assert.ok(record?.orderSlug);
    const billSlugs = (await call<{ billSlugs: string[] }>(advanced + "/orders/" + record.orderSlug + "/bills", 201,
      cashier, { expectedSubtotalPaisa: 12000 }, "schedule-bill")).data.billSlugs;
    const scheduledBillPath = advanced + "/bills/" + billSlugs[0];
    const scheduledBill = (await call<Bill>(scheduledBillPath, 200, cashier)).data;
    const scheduledPayment = (await call<{ bill: Bill }>(scheduledBillPath + "/tenders", 201, cashier, {
      method: "bank_transfer", reference: "schedule-bill-transfer", amountPaisa: 12000, expectedVersion: scheduledBill.version,
    }, "schedule-pay")).data;
    await call(scheduledBillPath + "/receipt", 201, cashier, { expectedVersion: scheduledPayment.bill.version }, "schedule-issue");
    const scheduledTicket = await prisma.tickets.findFirstOrThrow({ where: { order_slug: record.orderSlug } });
    const scheduledPrep = outlet + "/prep/tickets/" + scheduledTicket.slug + "/advance";
    await call(scheduledPrep, 200, barista, { expectedVersion: scheduledTicket.version, action: "start" }, "schedule-prep");
    await call(scheduledPrep, 200, barista, { expectedVersion: scheduledTicket.version + 1, action: "mark_ready" }, "schedule-ready");
    await call(outlet + "/prep/expo/" + record.orderSlug + "/handoff", 200, expo,
      { tickets: [{ slug: scheduledTicket.slug, version: scheduledTicket.version + 2 }] }, "schedule-handoff");
    assert.equal((await call<{ readyForCompletion: boolean }[]>(schedules, 200, cashier)).data[0]?.readyForCompletion, true);
    const completed = (await call<{ status: string }>(outlet + advance, 200, expo,
      { action: "complete", expectedVersion: 2 }, "schedule-complete")).data;
    assert.equal(completed.status, "completed");

    const pickup = (await call<{ slug: string }>(schedules, 201, cashier, { ...delivery, channel: "takeaway", address: undefined }, "schedule-pickup")).data;
    await call(schedules + "/" + pickup.slug + "/advance", 200, owner, { action: "cancel", expectedVersion: 1 }, "schedule-cancel");
    assert.equal((await call<{ slug: string }[]>(schedules, 200, cashier)).data.some((row) => row.slug === pickup.slug), false);
    assert.equal((await call<{ slug: string; status: string }[]>(schedules + "?history=true", 200, cashier)).data
      .find((row) => row.slug === pickup.slug)?.status, "cancelled");

    const reviews = outlet + "/payments/reviews";
    type Review = {
      slug: string; version: number; canVerify: boolean; canReleaseUnissued: boolean;
      amountMinor: number; paymentStatus: string; reviewReason: string | null;
      providerReference: string | null; history: { action: string; details: Record<string, unknown> }[];
    };
    async function reserveForReview(key: string) {
      const order = (await call<{ billSlugs: [string] }>(advanced + "/counter-orders", 201, cashier, {
        expectedSubtotalPaisa: 12000, items: [{ productSlug: "product-espresso-patan", quantity: 1 }],
      }, key + "-order")).data;
      const billPath = advanced + "/bills/" + order.billSlugs[0];
      const bill = (await call<Bill>(billPath, 200, cashier)).data;
      const tender = (await call<{ tenderSlug: string; bill: Bill }>(billPath + "/tenders", 201, cashier, {
        method: "khalti", expectedVersion: bill.version, amountPaisa: bill.totalPaisa,
      }, key + "-tender")).data;
      return { ...tender, billPath, checkout: advanced + "/tenders/" + tender.tenderSlug, path: reviews + "/" + tender.tenderSlug };
    }

    await t.test("ambiguous initiation retains its reservation and rejects retries", async () => {
      for (const [failure, expectedStatus] of [["timeout", 504], ["lost", 502], ["malformed", 502]] as const) {
        const row = await reserveForReview("review-" + failure);
        initiateFailure = failure;
        const startsBefore = khaltiStarts;
        assert.equal((await startKhalti(row.checkout)).status, expectedStatus);
        initiateFailure = null;
        assert.equal((await startKhalti(row.checkout)).status, 409);
        assert.equal(khaltiStarts, startsBefore + 1);
        const review = (await call<Review>(row.path, 200, finance)).data;
        assert.equal(review.paymentStatus, "requires_review");
        assert.equal(review.reviewReason, failure === "timeout" ? "PROVIDER_TIMEOUT" : "INITIATION_UNKNOWN");
        assert.equal(review.amountMinor, 12000);
        assert.equal(review.providerReference, null);
        assert.equal(review.canVerify, false);
        assert.equal((await call(row.path + "/verify", 409, finance, {}, "review-" + failure + "-lookup")).code, "PAYMENT_REVIEW_REQUIRED");
        assert.equal((await call(row.path + "/resolve", 409, finance, { expectedVersion: review.version }, "review-" + failure + "-manual")).code, "PAYMENT_EVIDENCE_REQUIRED");
        assert.equal((await call<Bill>(row.billPath, 200, cashier)).data.availablePaisa, 0);
        await call(row.billPath + "/tenders", 409, cashier, {
          method: "bank_transfer", reference: "attempted-replacement", amountPaisa: 12000, expectedVersion: row.bill.version,
        }, "review-" + failure + "-replacement");
      }
    });

    await t.test("interrupted attempt is visible, evidence is scoped, and concurrent releases are safe", async () => {
      const interrupted = await reserveForReview("review-crash");
      await prisma.billing_tenders.update({ where: { slug: interrupted.tenderSlug }, data: {
        checkout_state: "initiating", checkout_started_at: new Date(Date.now() - 60_000),
      } });
      const startsBefore = khaltiStarts;
      assert.equal((await startKhalti(interrupted.checkout)).status, 409);
      assert.equal(khaltiStarts, startsBefore);
      const review = (await call<Review>(interrupted.path, 200, finance)).data;
      assert.equal(review.reviewReason, "INITIATION_INTERRUPTED");
      const list = (await call<Review[]>(reviews + "?limit=100", 200, cashier)).data;
      assert.ok(list.some(item => item.slug === interrupted.tenderSlug));
      await call(interrupted.path, 403, barista);
      await call(interrupted.path.replace(outlet, secondOutlet), 404, owner);
      await call(interrupted.path + "/escalate", 403, cashier, { expectedVersion: review.version }, "review-cashier-denied");
      await call(interrupted.path + "/escalate", 400, finance,
        { expectedVersion: review.version, caseReference: "https://untrusted.example.test/receipt" }, "review-invalid-evidence");
      const evidence = { expectedVersion: review.version, caseReference: "SUPPORT-2026-001" };
      await call(interrupted.path + "/escalate", 200, finance, evidence, "review-support-case");
      await call(interrupted.path + "/escalate", 409, finance, evidence, "review-stale-case");
      const history = (await call<Review>(interrupted.path, 200, finance)).data.history;
      assert.ok(history.some(event => event.action === "payment.review_escalated" && event.details.caseReference === evidence.caseReference));
      const tenantSignup = await call<{ csrfToken: string; outletSlugs: string[] }>("/auth/register", 201, undefined, {
        businessName: "Independent Cafe", outletName: "Outside Outlet", ownerName: "Owner",
        email: "independent-owner@example.test", password,
      });
      const other = { cookie: tenantSignup.response.headers.get("set-cookie")!.split(";")[0]!, csrf: tenantSignup.data.csrfToken };
      await call(interrupted.path, 404, other);
      await call(interrupted.path.replace(outlet, "/outlets/" + tenantSignup.data.outletSlugs[0]), 404, other);

      const unissued = await reserveForReview("review-unused");
      const initial = (await call<Review>(unissued.path, 200, finance)).data;
      assert.equal(initial.canReleaseUnissued, true);
      const body = { expectedVersion: initial.version };
      const key = "review-release-race";
      const [first, second] = await Promise.all([
        call(unissued.path + "/resolve", 200, finance, body, key),
        call(unissued.path + "/resolve", 200, finance, body, key),
      ]);
      assert.deepEqual(first.data, second.data);
      await call(unissued.path + "/resolve", 409, owner, body, "review-release-other");
      const updated = (await call<Bill>(unissued.billPath, 200, cashier)).data;
      assert.equal(updated.availablePaisa, 12000);
      assert.equal(updated.version, unissued.bill.version + 1);
      assert.equal((await startKhalti(unissued.checkout)).status, 404);
    });

    await t.test("verified outcome is atomic and duplicate provider references leave the bill reserved", async () => {
      const row = await reserveForReview("review-transaction");
      assert.equal((await startKhalti(row.checkout)).status, 200);
      khaltiTransaction = "unique-recovery-reference";
      await prisma.$executeRawUnsafe(`
        CREATE FUNCTION test_payment_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
          IF NEW.action = 'payment.review_resolved' THEN RAISE EXCEPTION 'fixture write failure'; END IF;
          RETURN NEW;
        END; $$`);
      await prisma.$executeRawUnsafe(`CREATE TRIGGER test_payment_audit_failure BEFORE INSERT ON audit_logs
        FOR EACH ROW EXECUTE FUNCTION test_payment_audit_failure()`);
      try {
        await call(row.path + "/verify", 500, finance, {}, "review-atomic-abort");
      } finally {
        await prisma.$executeRawUnsafe("DROP TRIGGER test_payment_audit_failure ON audit_logs");
        await prisma.$executeRawUnsafe("DROP FUNCTION test_payment_audit_failure()");
      }
      const rolledBack = (await call<Bill>(row.billPath, 200, cashier)).data;
      assert.equal(rolledBack.availablePaisa, 0);
      assert.equal(rolledBack.remainingPaisa, 12000);
      assert.equal(rolledBack.version, row.bill.version);
      const [first, second] = await Promise.all([
        call<{ state: string }>(row.path + "/verify", 200, finance, {}, "review-verify-operator-1"),
        call<{ state: string }>(row.path + "/verify", 200, owner, {}, "review-verify-operator-2"),
      ]);
      assert.equal(first.data.state, "confirmed");
      assert.equal(second.data.state, "confirmed");
      const verified = (await call<Review>(row.path, 200, finance)).data;
      assert.equal(verified.paymentStatus, "verified_success");
      assert.match(verified.providerReference ?? "", /^fixture-pidx-/);
      assert.equal(verified.history.filter(event => event.action === "payment.review_resolved").length, 1);
      const duplicate = await reserveForReview("review-duplicate");
      assert.equal((await startKhalti(duplicate.checkout)).status, 200);
      assert.equal((await call(duplicate.path + "/verify", 409, finance, {}, "review-verify-existing-reference")).code,
        "PAYMENT_REFERENCE_EXISTS");
      assert.equal((await call<Review>(duplicate.path, 200, finance)).data.reviewReason, "DUPLICATE_PROVIDER_REFERENCE");
      assert.equal((await call<Bill>(duplicate.billPath, 200, cashier)).data.availablePaisa, 0);
    });
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await prisma.$disconnect();
  }
});