import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { startFixture, checkoutTestLimit, patan, thamel, remote, trialBusiness } from "../fixtures/web-fixture.js";
import { validateExchange } from "./helpers/openapi-validator.js";
import { observeRouteMounts, writeCoverage } from "./helpers/route-coverage.js";

type Actor = { cookie: string; csrf: string };
const origin = "http://127.0.0.1:4175";

test("live HTTP contracts cover roles, tenancy, POS, payments, and subscriptions", async t => {
  const mounts = observeRouteMounts();
  const password = randomBytes(24).toString("base64url");
  const fixture = await startFixture(origin, password);
  const routes = mounts.implemented(fixture.app);
  mounts.restore();
  assert.ok(routes.size > 80, "Expected to enumerate the mounted v2 API");
  const server = fixture.app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    fixture.restoreFetch();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await fixture.prisma.$disconnect();
    const coverage = writeCoverage(routes);
    assert.deepEqual(coverage.implementedUndocumented, []);
    assert.deepEqual(coverage.documentedUnimplemented, []);
  });
  const addr = server.address();
  assert.ok(addr && typeof addr !== "string");
  const api = "http://127.0.0.1:" + addr.port + "/api/v2";
  const failures: string[] = [];

  async function call<T = Record<string, unknown>>(method: string, path: string, status: number, options: {
    actor?: Actor; body?: unknown; raw?: string; key?: string; invalidRequest?: boolean; bearer?: string;
  } = {}) {
    const headers = new Headers({ Origin: origin });
    if (options.actor) {
      headers.set("Cookie", options.actor.cookie);
      headers.set("X-CSRF-Token", options.actor.csrf);
    }
    if (!["GET", "HEAD"].includes(method)) headers.set("Idempotency-Key", options.key ?? randomUUID());
    if (options.raw !== undefined || options.body !== undefined) headers.set("Content-Type", "application/json");
    if (options.bearer) headers.set("Authorization", "Bearer " + options.bearer);
    const url = api + path;
    const response = await fetch(url, {
      method, headers, body: options.raw ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
    });
    assert.equal(response.status, status, `${method} ${path}`);
    try {
      await validateExchange(response.clone(), { method, url, headers, body: options.body, invalidRequest: options.invalidRequest });
    } catch (error) {
      failures.push(error instanceof Error ? error.message : String(error));
    }
    const isJson = response.headers.get("content-type")?.startsWith("application/json");
    const parsed = isJson ? await response.json() as { data: T; status: { code: string }; meta: { pagination?: { nextCursor: string | null; limit: number } } } : undefined;
    return { data: parsed?.data as T, code: parsed?.status.code, pagination: parsed?.meta.pagination, response };
  }
  async function login(role: string): Promise<Actor> {
    const login = await call<{ csrfToken: string }>("POST", "/auth/login", 200, { body: { identifier: role + "@example.test", password } });
    return { cookie: login.response.headers.get("set-cookie")!.split(";")[0]!, csrf: login.data.csrfToken };
  }

  await call("GET", "/health/live", 200);
  await call("GET", "/health/ready", 200);
  await call("GET", "/auth/session", 401, { invalidRequest: true });
  await call("POST", "/auth/login", 400, { raw: "{", invalidRequest: true });
  await call("POST", "/auth/login", 401, { body: { identifier: "cashier@example.test", password: "incorrect" } });
  const owner = await login("owner");
  const cashier = await login("cashier");
  const remoteOwner = await login("remote");
  const admin = await login("admin");
  const trial = await login("trial");
  const stale = await login("finance");
  await call("GET", "/auth/session", 200, { actor: stale });
  const expired = await fixture.prisma.staff_sessions.updateMany({
    where: { user_slug: "user-demo-finance" }, data: { expires_at: new Date(Date.now() - 1000) },
  });
  assert.equal(expired.count, 1);
  await call("GET", "/auth/session", 401, { actor: stale });
  await call("GET", "/auth/session", 200, { actor: owner });
  const firstOutlet = await call<{ slug: string }[]>("GET", "/outlets?limit=1", 200, { actor: owner });
  assert.equal(firstOutlet.pagination?.limit, 1);
  assert.ok(firstOutlet.pagination.nextCursor);
  const nextOutlet = await call<{ slug: string }[]>("GET", "/outlets?limit=1&cursor=" + encodeURIComponent(firstOutlet.pagination.nextCursor), 200, { actor: owner });
  assert.notEqual(firstOutlet.data[0]?.slug, nextOutlet.data[0]?.slug);
  const outlet = await call<{ businessDate: string }>("GET", "/outlets/" + patan, 200, { actor: owner });
  await call("GET", "/outlets/" + thamel, 404, { actor: cashier });
  await call("GET", "/platform/overview", 403, { actor: cashier });
  await call("GET", "/platform/overview", 200, { actor: admin });
  await call("GET", "/platform/mail/status", 403, { actor: owner });
  const mailStatus = await call("GET", "/platform/mail/status", 200, { actor: admin });
  assert.equal(mailStatus.data.configured, false);
  const mailBody = { to: "recipient@example.test", template: "security_alert", idempotencyKey: randomUUID() };
  await call("POST", "/platform/mail/dispatch", 403, { actor: owner, body: mailBody });
  const delivery = await call("POST", "/platform/mail/dispatch", 200, { actor: admin, body: mailBody });
  assert.equal(delivery.data.status, "skipped_disabled");
  const replayedDelivery = await call("POST", "/platform/mail/dispatch", 200, { actor: admin, body: mailBody });
  assert.deepEqual(replayedDelivery.data, delivery.data);
  await call("GET", "/platform/subscription-plans", 200, { actor: admin });
  await call("GET", "/subscription-plans", 200);
  await call("GET", "/subscription-plans/web-fixture-plan", 200);
  const trialPath = "/businesses/" + trialBusiness + "/subscription";
  await call("GET", trialPath, 200, { actor: trial });
  await call("GET", trialPath + "/entitlements", 200, { actor: trial });
  await call("GET", trialPath + "/usage", 200, { actor: trial });
  await call("GET", trialPath + "/usage", 404, { actor: owner });
  await call("GET", trialPath + "/invoices", 200, { actor: trial });
  await call("GET", trialPath + "/payments", 200, { actor: trial });

  const local = "/outlets/" + patan;
  const foreign = "/outlets/" + remote;
  await call("GET", local + "/counter/menu", 200, { actor: cashier });
  await call("GET", local + "/counter/registers", 200, { actor: cashier });
  await call("GET", local + "/floor/tables", 200, { actor: cashier });
  await call("GET", local + "/billing/methods", 200, { actor: cashier });
  await call("GET", local + "/billing/gateways", 403, { actor: cashier });
  await call("GET", local + "/billing/gateways", 200, { actor: owner });
  const opened = await call<{ slug: string }>("POST", local + "/counter/registers/register-main-patan/open", 201,
    { actor: cashier, body: { openingFloatPaisa: 0 } });
  const sale = { drawerSlug: opened.data.slug, channel: "takeaway", expectedTotalPaisa: 12000, tenderedPaisa: 15000,
    items: [{ productSlug: "product-espresso-patan", quantity: 1 }] };
  const key = randomUUID();
  const paid = await call<{ slug: string; totalPaisa: number; changePaisa: number }>("POST", local + "/counter/sales", 201, { actor: cashier, body: sale, key });
  assert.equal(paid.data.totalPaisa, 12000);
  assert.equal(paid.data.changePaisa, 3000);
  const replay = await call("POST", local + "/counter/sales", 201, { actor: cashier, body: sale, key });
  assert.deepEqual(replay.data, paid.data);
  await call("POST", local + "/counter/sales", 409, { actor: cashier, body: { ...sale, tenderedPaisa: 20000 }, key });
  await call("GET", local + "/counter/receipts/" + paid.data.slug, 200, { actor: cashier });
  const fiscal = "fiscal-web-contract";
  await fixture.prisma.resource_slugs.create({ data: { slug: fiscal, kind: "fiscal" } });
  await fixture.prisma.fiscal_documents.create({ data: {
    slug: fiscal, invoice_slug: paid.data.slug, outlet_slug: patan, created_by: "user-demo-owner",
    seller_pan: "123456789", buyer_pan: "", buyer_name: "Fixture buyer", fiscal_year: "2083.084",
    document_number: "FIX-WEB-1", document_date: "2083.08.10", kind: "invoice",
    taxable_paisa: 0, vat_paisa: 0, exempt_paisa: paid.data.totalPaisa,
  } });
  const fiscalRoute = local + "/billing/fiscal";
  await call("GET", fiscalRoute, 200, { actor: owner });
  const preview = await call<{ integrity: string; totals: { totalPaisa: number } }>("GET", fiscalRoute + "/" + fiscal, 200, { actor: owner });
  assert.equal(preview.data.integrity, "matched");
  assert.equal(preview.data.totals.totalPaisa, paid.data.totalPaisa);
  const pdf = await call("GET", fiscalRoute + "/" + fiscal + "/pdf?format=thermal", 200, { actor: owner });
  assert.equal(pdf.response.headers.get("cache-control"), "no-store");
  await call("GET", foreign + "/billing/fiscal/" + fiscal, 404, { actor: remoteOwner });
  await call("POST", fiscalRoute + "/" + fiscal + "/submit", 409, { actor: owner, body: {} });
  const stage = await call("POST", fiscalRoute, 409, { actor: owner, body: {
    receiptSlug: paid.data.slug, sellerPan: "123456789", buyerPan: "", buyerName: "Fixture buyer", fiscalYear: "2083.084",
    documentNumber: "FIX-WEB-2", documentDate: "2083.08.10", taxablePaisa: 0, vatPaisa: 0, exemptPaisa: paid.data.totalPaisa,
  } });
  assert.equal(stage.code, "FISCAL_SNAPSHOT_REQUIRED");
  await fixture.prisma.fiscal_documents.update({
    where: { slug: fiscal }, data: { exempt_paisa: paid.data.totalPaisa + 1 },
  });
  const blockedExport = await call("GET", fiscalRoute + "/" + fiscal + "/pdf", 409, { actor: owner });
  assert.equal(blockedExport.code, "FISCAL_TOTAL_MISMATCH");
  const date = outlet.data.businessDate;
  const sales = "/reports/sales?" + new URLSearchParams({ from: date, to: date });
  const report = await call<{ grossPaisa: number; receipts: number }[]>("GET", local + sales, 200, { actor: owner });
  assert.equal(report.data.reduce((sum, row) => sum + row.grossPaisa, 0), 12000);
  assert.equal(report.data.reduce((sum, row) => sum + row.receipts, 0), 1);
  await call("GET", local + sales + "&export=csv", 200, { actor: owner });
  const otherReport = await call<unknown[]>("GET", foreign + sales, 200, { actor: remoteOwner });
  assert.deepEqual(otherReport.data, []);
  await call("GET", foreign + sales, 404, { actor: owner });
  await call("GET", local + "/inventory/items", 200, { actor: owner });
  await call("GET", local + "/prep/stations", 200, { actor: owner });
  const order = (suffix: string) => ({ expectedSubtotalPaisa: 12000, items: [{ productSlug: "product-espresso-" + suffix, quantity: 1 }] });
  const foreignBill = await call<{ billSlugs: string[] }>("POST", foreign + "/billing/counter-orders", 201, { actor: remoteOwner, body: order("lalitpur") });
  await call("GET", local + "/billing/bills/" + foreignBill.data.billSlugs[0], 404, { actor: owner });
  async function reserve(method: string) {
    const init = await call<{ billSlugs: string[] }>("POST", local + "/billing/counter-orders", 201, { actor: cashier, body: order("patan") });
    const bill = local + "/billing/bills/" + init.data.billSlugs[0];
    const details = await call<{ version: number; totalPaisa: number }>("GET", bill, 200, { actor: cashier });
    const tender = await call<{ tenderSlug: string }>("POST", bill + "/tenders", 201, { actor: cashier, body: {
      expectedVersion: details.data.version, amountPaisa: details.data.totalPaisa, method,
    } });
    return { bill, checkout: local + "/billing/tenders/" + tender.data.tenderSlug, slug: tender.data.tenderSlug };
  }
  const staff = await call<{ slug: string; roleSlug: string; status: string }[]>("GET", "/staff/memberships", 200, { actor: remoteOwner });
  const membership = staff.data.find(row => row.slug === "user-demo-remote");
  assert.ok(membership);
  await call("PUT", "/staff/memberships/" + membership.slug, 404, { actor: owner, body: {
    roleSlug: "role-server", status: "suspended", outletSlugs: [patan],
  } });
  const unchangedStaff = await call<typeof staff.data>("GET", "/staff/memberships", 200, { actor: remoteOwner });
  assert.deepEqual(unchangedStaff.data, staff.data);
  const invite = await call<{ inviteToken: string }>("POST", "/staff/invitations", 201, { actor: owner, body: {
    identifier: "invited-web@example.test", roleSlug: "role-server", outletSlugs: [patan],
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
  } });
  await call("POST", "/staff/invitations/accept", 201, { body: { inviteToken: invite.data.inviteToken, displayName: "Invited Server", password } });
  await login("invited-web");

  const profile = "/outlets/" + thamel + "/billing/gateways/esewa";
  const config = { mode: "sandbox", enabled: true, merchantId: "qualification-thamel", secretKey: "fixture-test-key-only" };
  const savedProfile = await call<{ credentialVersion: number; configurationStatus: string }>(
    "PUT", profile, 200, { actor: owner, body: config },
  );
  assert.equal(savedProfile.data.credentialVersion, 1);
  assert.equal(savedProfile.data.configurationStatus, "locally_configured");
  const resavedProfile = await call<typeof savedProfile.data>("PUT", profile, 200, { actor: owner, body: config });
  assert.equal(resavedProfile.data.credentialVersion, 1);
  const rotatedProfile = await call<typeof savedProfile.data>("PUT", profile, 200, {
    actor: owner, body: { ...config, secretKey: "rotated-fixture-key-only" },
  });
  assert.equal(rotatedProfile.data.credentialVersion, 2);
  assert.ok(!JSON.stringify(rotatedProfile.data).includes("rotated-fixture-key-only"));
  await call("PUT", profile, 404, { actor: remoteOwner, body: config });

  const small = await call<{ billSlugs: string[] }>("POST", local + "/billing/counter-orders", 201, { actor: cashier, body: order("patan") });
  const smallBill = local + "/billing/bills/" + small.data.billSlugs[0];
  const before = await call<{ version: number; pendingPaisa: number }>("GET", smallBill, 200, { actor: cashier });
  const undersized = await call("POST", smallBill + "/tenders", 400, { actor: cashier, body: {
    method: "khalti", expectedVersion: before.data.version, amountPaisa: 999,
  } });
  assert.equal(undersized.code, "KHALTI_AMOUNT_TOO_LOW");
  const after = await call<typeof before.data>("GET", smallBill, 200, { actor: cashier });
  assert.equal(after.data.version, before.data.version);
  assert.equal(after.data.pendingPaisa, 0);

  const esewa = await reserve("esewa");
  await call("GET", foreign + "/billing/tenders/" + esewa.slug + "/checkout", 404, { actor: remoteOwner });
  const qr = await call<{ paymentLink: { url: string } }>("GET", esewa.checkout + "/checkout", 200, { actor: cashier });
  const token = new URL(qr.data.paymentLink.url).hash.slice(1);
  await call("GET", "/payments/checkout", 200, { bearer: token });
  const blockedRotation = await call("PUT", local + "/billing/gateways/esewa", 409, { actor: owner, body: {
    mode: "sandbox", enabled: true, merchantId: "EPAYTEST", secretKey: "different-pending-key",
  } });
  assert.equal(blockedRotation.code, "GATEWAY_PENDING_TENDERS");
  const pending = await call<{ state: string }>("POST", esewa.checkout + "/verify", 200, { actor: cashier, body: {} });
  assert.equal(pending.data.state, "pending");
  fixture.setEsewa("COMPLETE");
  const verificationKey = randomUUID();
  const verified = await call<{ state: string }>("POST", esewa.checkout + "/verify", 200,
    { actor: cashier, body: {}, key: verificationKey });
  assert.equal(verified.data.state, "confirmed");
  const repeated = await call("POST", esewa.checkout + "/verify", 200, { actor: cashier, body: {}, key: verificationKey });
  assert.deepEqual(repeated.data, verified.data);
  const bill = await call<{ version: number; collectedPaisa: number; totalPaisa: number }>("GET", esewa.bill, 200, { actor: cashier });
  assert.equal(bill.data.collectedPaisa, bill.data.totalPaisa);
  const receipt = await call<{ totalPaisa: number }>("POST", esewa.bill + "/receipt", 201,
    { actor: cashier, body: { expectedVersion: bill.data.version } });
  assert.equal(receipt.data.totalPaisa, bill.data.totalPaisa);
  const settlements = local + "/billing/settlements";
  async function matchDeposit(method: "esewa" | "khalti", tenderSlug: string, confirmedPaisa: number) {
    const unmatched = await call<{ tenders: { slug: string; amountPaisa: number; reference: string }[] }>(
      "GET", settlements + "/unmatched?method=" + method, 200, { actor: owner },
    );
    const tender = unmatched.data.tenders.find(row => row.slug === tenderSlug);
    assert.equal(tender?.amountPaisa, confirmedPaisa);
    assert.ok(tender.reference);
    const deposit = {
      method, depositReference: "fixture-deposit-" + method, settlementDate: date, tenderSlugs: [tenderSlug],
      feePaisa: 50, netPaisa: confirmedPaisa - 50,
    };
    const mismatch = await call("POST", settlements, 400, { actor: owner, body: { ...deposit, netPaisa: confirmedPaisa } });
    assert.equal(mismatch.code, "SETTLEMENT_TOTAL_MISMATCH");
    const foreignDeposit = await call("POST", foreign + "/billing/settlements", 409, { actor: remoteOwner, body: deposit });
    assert.equal(foreignDeposit.code, "SETTLEMENT_ITEMS_CHANGED");
    const depositKey = randomUUID();
    const saved = await call<{ grossPaisa: number; feePaisa: number; netPaisa: number }>(
      "POST", settlements, 201, { actor: owner, body: deposit, key: depositKey },
    );
    assert.equal(saved.data.grossPaisa, confirmedPaisa);
    assert.equal(saved.data.netPaisa, confirmedPaisa - saved.data.feePaisa);
    const repeated = await call("POST", settlements, 201, { actor: owner, body: deposit, key: depositKey });
    assert.deepEqual(repeated.data, saved.data);
    await call("POST", settlements, 409, { actor: owner, body: { ...deposit, depositReference: "duplicate-" + method } });
  }
  await matchDeposit("esewa", esewa.slug, receipt.data.totalPaisa);

  const settledKhalti = await reserve("khalti");
  await call("POST", settledKhalti.checkout + "/checkout", 200, { actor: cashier });
  fixture.setKhaltiLookup("Completed");
  const completedKhalti = await call<{ state: string }>("POST", settledKhalti.checkout + "/verify", 200, { actor: cashier, body: {} });
  assert.equal(completedKhalti.data.state, "confirmed");
  const khaltiBill = await call<{ version: number; collectedPaisa: number; totalPaisa: number }>("GET", settledKhalti.bill, 200, { actor: cashier });
  assert.equal(khaltiBill.data.collectedPaisa, khaltiBill.data.totalPaisa);
  const khaltiReceipt = await call<{ totalPaisa: number }>("POST", settledKhalti.bill + "/receipt", 201,
    { actor: cashier, body: { expectedVersion: khaltiBill.data.version } });
  assert.equal(khaltiReceipt.data.totalPaisa, khaltiBill.data.totalPaisa);
  await matchDeposit("khalti", settledKhalti.slug, khaltiReceipt.data.totalPaisa);
  fixture.setKhaltiLookup("User canceled");
  const denied = await reserve("khalti");
  await call("GET", denied.checkout + "/checkout", 405, { actor: cashier });
  await call("POST", denied.checkout + "/checkout", 200, { actor: cashier });
  assert.equal((await call<{ state: string }>("POST", denied.checkout + "/verify", 200, { actor: cashier, body: {} })).data.state, "failed");
  fixture.setKhalti("timeout");
  const uncertain = await reserve("khalti");
  await call("POST", uncertain.checkout + "/checkout", 504, { actor: cashier });
  await call("POST", uncertain.checkout + "/checkout", 409, { actor: cashier });
  await call("GET", local + "/payments/reviews", 200, { actor: owner });
  const review = await call<{ paymentStatus: string }>("GET", local + "/payments/reviews/" + uncertain.slug, 200, { actor: owner });
  assert.equal(review.data.paymentStatus, "requires_review");

  await call("GET", "/business", 200, { actor: owner });
  await call("GET", "/dashboards/summary", 200, { actor: owner });
  await call("GET", "/audit", 200, { actor: owner });
  await call("GET", "/audit/summary", 200, { actor: owner });
  await call("GET", local + "/counter/daybook", 200, { actor: cashier });
  await call("GET", local + "/counter/drawers", 200, { actor: cashier });
  await call("GET", local + "/counter/holds", 200, { actor: cashier });
  await call("GET", local + "/counter/receipts", 200, { actor: cashier });
  await call("GET", local + "/equipment/devices", 200, { actor: owner });
  await call("GET", local + "/equipment/registers", 200, { actor: owner });
  await call("GET", local + "/floor/guest-orders", 200, { actor: cashier });
  await call("GET", local + "/floor/reservations", 403, { actor: cashier });
  await call("GET", local + "/floor/reservations", 200, { actor: owner });
  await call("GET", local + "/billing/bills", 200, { actor: cashier });
  await call("GET", local + "/billing/fiscal", 200, { actor: owner });
  await call("GET", local + "/billing/settlements", 200, { actor: owner });

  for (let attempt = 1; attempt <= checkoutTestLimit; attempt++) {
    const throttled = await call("GET", "/payments/checkout", attempt === checkoutTestLimit ? 429 : 404, { invalidRequest: true });
    if (attempt === checkoutTestLimit) assert.equal(throttled.code, "PAYMENT_CHECKOUT_LIMIT");
  }
  // Temporarily break a report dependency in this disposable database to verify the real 500 envelope.
  await fixture.prisma.$executeRaw`ALTER TABLE billing_refunds RENAME TO web_001_fixture_refunds`;
  try {
    const fault = await call("GET", local + sales, 500, { actor: owner });
    assert.equal(fault.code, "INTERNAL_ERROR");
  } finally {
    await fixture.prisma.$executeRaw`ALTER TABLE web_001_fixture_refunds RENAME TO billing_refunds`;
  }
  await call("POST", "/auth/logout", 204, { actor: owner });
  await call("GET", "/auth/session", 401, { actor: owner, invalidRequest: true });
  assert.deepEqual(failures, [], "Contract mismatches");
});
