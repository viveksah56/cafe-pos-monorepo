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
  AUTH_TOKEN_SECRET: randomBytes(32).toString("base64url"),
});
const { createApp } = await import("@/app");
const { prisma } = await import("../../src/infrastructure/database/client.js");

type Actor = { cookie: string; csrfToken: string };

type AuditRow = {
  slug: string;
  action: string;
  outcome: string;
  actorType: string;
  actorRoleSlug: string | null;
  actorEmail: string | null;
  requiredPermission: string | null;
  deviceSlug: string | null;
  deviceType: string | null;
  deviceOs: string | null;
  deviceBrowser: string | null;
  ipAddress: string | null;
  requestRef: string | null;
};

test("role-privileged audit log, device metadata capture, tenant isolation, and immutability", async () => {
  assert.equal(await prisma.businesses.count(), 0, "Use an empty, migrated test database");
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as { port: number };
  const base = `http://127.0.0.1:${port}/api/v2`;

  async function request<T>(
    path: string,
    options: { method?: string; actor?: Actor; body?: unknown; key?: string; ua?: string; expectStatus: number },
  ) {
    const headers: Record<string, string> = {
      Origin: origin,
      "User-Agent": options.ua ?? "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 Chrome/128.0.0.0 Safari/537.36",
    };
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
    return { ...(text ? inspectEnvelope(response, JSON.parse(text)) : {}), cookie } as { data: T; code?: string; cookie?: string };
  }

  try {
    // 1. Register tenant 1 (captured with desktop Chrome UA)
    const reg1 = await request<{ outletSlugs: string[]; csrfToken: string }>("/auth/register", {
      method: "POST",
      body: {
        businessName: "Audit Roast",
        outletName: "Patan Audit",
        ownerName: "Owner One",
        email: "owner1@auditroast.example",
        password: "StrongOwnerPassword!1",
      },
      expectStatus: 201,
    });
    const owner1: Actor = { cookie: reg1.cookie!, csrfToken: reg1.data.csrfToken };
    const outlet1 = reg1.data.outletSlugs[0]!;

    // 2. Failed login attempt from a mobile Flutter/Dart UA
    await request("/auth/login", {
      method: "POST",
      ua: "Dart/3.14 (dart:io) CafePosMobile",
      body: { identifier: "owner1@auditroast.example", password: "WrongPassword!123" },
      expectStatus: 401,
    });

    // 3. Invite a cashier (no audit.read) and a finance user (has audit.read)
    const inviteExpiry = new Date(Date.now() + 3600_000).toISOString();
    const cashierInvite = await request<{ inviteToken: string }>("/staff/invitations", {
      method: "POST",
      actor: owner1,
      key: "invite-cashier-audit",
      body: {
        identifier: "cashier@auditroast.example",
        roleSlug: "role-cashier",
        outletSlugs: [outlet1],
        expiresAt: inviteExpiry,
      },
      expectStatus: 201,
    });
    await request("/staff/invitations/accept", {
      method: "POST",
      body: { inviteToken: cashierInvite.data.inviteToken, displayName: "Cashier One", password: "CashierPassword!1" },
      expectStatus: 201,
    });
    const cashierLogin = await request<{ csrfToken: string }>("/auth/login", {
      method: "POST",
      ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1",
      body: { identifier: "cashier@auditroast.example", password: "CashierPassword!1" },
      expectStatus: 200,
    });
    const cashier: Actor = { cookie: cashierLogin.cookie!, csrfToken: cashierLogin.data.csrfToken };

    // Cashier is denied audit.read -> 403 and logged as denied!
    await request("/audit", {
      actor: cashier,
      ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1",
      expectStatus: 403,
    });

    const financeInvite = await request<{ inviteToken: string }>("/staff/invitations", {
      method: "POST",
      actor: owner1,
      key: "invite-finance-audit",
      body: {
        identifier: "finance@auditroast.example",
        roleSlug: "role-finance",
        outletSlugs: [outlet1],
        expiresAt: inviteExpiry,
      },
      expectStatus: 201,
    });
    await request("/staff/invitations/accept", {
      method: "POST",
      body: { inviteToken: financeInvite.data.inviteToken, displayName: "Finance One", password: "FinancePassword!1" },
      expectStatus: 201,
    });
    const financeLogin = await request<{ csrfToken: string }>("/auth/login", {
      method: "POST",
      body: { identifier: "finance@auditroast.example", password: "FinancePassword!1" },
      expectStatus: 200,
    });
    const finance: Actor = { cookie: financeLogin.cookie!, csrfToken: financeLogin.data.csrfToken };

    // 4. Enroll device & issue credential
    const device = await request<{ deviceSlug: string; enrollmentCode: string }>(`/outlets/${outlet1}/device-enrollments`, {
      method: "POST",
      actor: owner1,
      key: "enroll-pos-1",
      body: { name: "Front POS", kind: "register" },
      expectStatus: 201,
    });
    await request("/devices/credentials", {
      method: "POST",
      ua: "CafePosTerminal/1.0 pos-terminal",
      body: { enrollmentCode: device.data.enrollmentCode },
      expectStatus: 201,
    });

    // 5. Owner & Finance can read audit logs with full device info
    const ownerAudit = await request<AuditRow[]>("/audit?limit=50", { actor: owner1, expectStatus: 200 });
    const actions = ownerAudit.data.map((row) => row.action);
    assert.ok(actions.includes("tenant.registered"));
    assert.ok(actions.includes("auth.login_failed"));
    assert.ok(actions.includes("auth.permission_denied"));
    assert.ok(actions.includes("staff.invited"));
    assert.ok(actions.includes("device.enrolled"));
    assert.ok(actions.includes("device.credential_issued"));

    const failedLogin = ownerAudit.data.find((row) => row.action === "auth.login_failed")!;
    assert.equal(failedLogin.outcome, "failed");
    assert.equal(failedLogin.deviceType, "mobile");
    assert.equal(failedLogin.deviceBrowser, "Flutter/Dart");
    assert.ok(failedLogin.ipAddress);
    assert.ok(failedLogin.requestRef);

    const deniedEvent = ownerAudit.data.find((row) => row.action === "auth.permission_denied")!;
    assert.equal(deniedEvent.outcome, "denied");
    assert.equal(deniedEvent.requiredPermission, "audit.read");
    assert.equal(deniedEvent.actorRoleSlug, "role-cashier");
    assert.equal(deniedEvent.deviceOs, "iOS");

    const deviceIssued = ownerAudit.data.find((row) => row.action === "device.credential_issued")!;
    assert.equal(deviceIssued.actorType, "device");
    assert.equal(deviceIssued.deviceSlug, device.data.deviceSlug);
    assert.equal(deviceIssued.deviceType, "pos_terminal");

    const financeAudit = await request<AuditRow[]>("/audit?limit=50", { actor: finance, expectStatus: 200 });
    assert.ok(financeAudit.data.length > 0);

    const summary = await request<{ outcomes: Record<string, number>; deviceTypes: Record<string, number> }>("/audit/summary", {
      actor: owner1,
      expectStatus: 200,
    });
    assert.ok((summary.data.outcomes.success ?? 0) >= 4);
    assert.ok((summary.data.outcomes.denied ?? 0) >= 1);
    assert.ok((summary.data.outcomes.failed ?? 0) >= 1);

    // 6. Tenant 2 isolation
    const reg2 = await request<{ csrfToken: string }>("/auth/register", {
      method: "POST",
      body: {
        businessName: "Other Audit Cafe",
        outletName: "Thamel",
        ownerName: "Owner Two",
        email: "owner2@otheraudit.example",
        password: "StrongOwnerPassword!2",
      },
      expectStatus: 201,
    });
    const owner2: Actor = { cookie: reg2.cookie!, csrfToken: reg2.data.csrfToken };
    const audit2 = await request<AuditRow[]>("/audit?limit=50", { actor: owner2, expectStatus: 200 });
    assert.equal(audit2.data.length, 1);
    assert.equal(audit2.data[0]!.action, "tenant.registered");

    // 7. Immutability trigger prevents UPDATE/DELETE
    await assert.rejects(
      () => prisma.audit_logs.update({ where: { slug: failedLogin.slug }, data: { outcome: "success" } }),
      /append-only/i,
    );
    await assert.rejects(
      () => prisma.audit_logs.delete({ where: { slug: failedLogin.slug } }),
      /append-only/i,
    );

    // 8. SEC-003: Retention policy, legal hold, archival batch, and secure export
    const initialPolicy = await request<{ version: number; disposalEnabled: boolean }>("/audit/retention", {
      actor: owner1,
      expectStatus: 200,
    });
    assert.equal(initialPolicy.data.version, 0);
    assert.equal(initialPolicy.data.disposalEnabled, false);

    const updatedPolicy = await request<{ version: number; activeRetentionDays: number }>("/audit/retention", {
      method: "PUT",
      actor: owner1,
      body: { activeRetentionDays: 180, archiveAfterDays: 30, disposalEnabled: false },
      expectStatus: 200,
    });
    assert.equal(updatedPolicy.data.version, 1);
    assert.equal(updatedPolicy.data.activeRetentionDays, 180);

    const hold = await request<{ slug: string; active: boolean }>("/audit/legal-holds", {
      method: "POST",
      actor: owner1,
      body: { outletSlug: outlet1, reason: "Fiscal reconciliation review", referenceCode: "HOLD-2026-01" },
      expectStatus: 201,
    });
    assert.equal(hold.data.active, true);

    const archive = await request<{ slug: string; recordCount: number; checksumSha256: string }>("/audit/archives", {
      method: "POST",
      actor: owner1,
      body: {
        from: new Date(Date.now() - 3600_000).toISOString(),
        to: new Date(Date.now() + 60_000).toISOString(),
      },
      expectStatus: 201,
    });
    assert.ok(archive.data.recordCount >= 5);
    assert.equal(archive.data.checksumSha256.length, 64);

    // Cashier is denied export (403); owner can export CSV/JSON scoped to tenant 1
    await request("/audit/exports", {
      method: "POST",
      actor: cashier,
      body: { format: "json" },
      expectStatus: 403,
    });
    const exported = await request<{ slug: string; recordCount: number; content: string }>("/audit/exports", {
      method: "POST",
      actor: owner1,
      body: { format: "csv", outletSlug: outlet1 },
      expectStatus: 201,
    });
    assert.ok(exported.data.recordCount >= 1);
    assert.ok(exported.data.content.includes("Slug"));

    const dryRun = await request<{ disposalAllowed: boolean; blockedReason: string | null }>("/audit/retention/dry-run", {
      method: "POST",
      actor: owner1,
      expectStatus: 200,
    });
    assert.equal(dryRun.data.disposalAllowed, false);
    assert.equal(dryRun.data.blockedReason, "DISPOSAL_DISABLED_BY_POLICY");

    await request(`/audit/legal-holds/${hold.data.slug}/release`, {
      method: "POST",
      actor: owner1,
      expectStatus: 200,
    });
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    await prisma.$disconnect();
  }
});
