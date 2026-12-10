import { readEnvelope } from "../response-fixture.js";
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
  DATABASE_URL: target, PUBLIC_ORIGIN: origin, NODE_ENV: "test", AUTH_TOKEN_SECRET: randomBytes(32).toString("base64url"),
});
const { createApp } = await import("@/app");
const { prisma } = await import("../../src/infrastructure/database/client.js");
const { hashPassword } = await import("@/modules/auth/services/password");
const { rolePresets } = await import("@/modules/access-control/services/roles");

const password = "FixturePassword!1";
const changedPassword = "ChangedFixturePassword!2";
const resetPassword = "ResetFixturePassword!3";
const business = "business-auth-test";
const otherBusiness = "business-auth-test-other";
const patan = "outlet-auth-patan";
const thamel = "outlet-auth-thamel";
const remote = "outlet-auth-remote";
const station = "station-auth-bar";
const ownerEmail = "owner-auth@example.test";
const adminEmail = "admin-auth@example.test";
const otherEmail = "other-auth@example.test";
const customerEmail = "customer-auth@example.test";
const deviceEmail = "device-auth@example.test";
const memberEmail = "worker-auth@example.test";

async function fixtures() {
  assert.equal(await prisma.businesses.count(), 0, "use an empty, migrated test database");
  const users = [
    { slug: "user-auth-owner", email: ownerEmail, role_slug: "role-owner", business_slug: business },
    { slug: "user-auth-admin", email: adminEmail, role_slug: "role-outlet-admin", business_slug: business },
    { slug: "user-auth-other", email: otherEmail, role_slug: "role-owner", business_slug: otherBusiness },
    { slug: "user-auth-customer", email: customerEmail, role_slug: "role-customer", business_slug: business },
    { slug: "user-auth-device", email: deviceEmail, role_slug: "role-device", business_slug: business },
  ];
  const hash = await hashPassword(password);
  await prisma.$transaction(async (tx) => {
    await tx.resource_slugs.createMany({ data: [
      ...Object.keys(rolePresets).map((slug) => ({ slug, kind: "role" })),
      ...users.map(({ slug }) => ({ slug, kind: "user" })),
      ...[business, otherBusiness].map((slug) => ({ slug, kind: "business" })),
      ...[patan, thamel, remote].map((slug) => ({ slug, kind: "outlet" })),
      { slug: station, kind: "station" },
    ] });
    await tx.roles.createMany({ data: Object.entries(rolePresets).map(([slug, label]) => ({ slug, label })) });
    await tx.businesses.createMany({ data: [business, otherBusiness].map((slug) => ({ slug, name: slug })) });
    await tx.outlets.createMany({
      data: [patan, thamel, remote].map((slug) => ({ slug, name: slug, business_slug: slug === remote ? otherBusiness : business })),
    });
    await tx.stations.create({ data: { slug: station, outlet_slug: patan, name: "Bar", kind: "bar" } });
    await tx.users.createMany({ data: users.map((user) => ({ ...user, name: user.slug, password_hash: hash })) });
    await tx.outlet_memberships.create({ data: { user_slug: "user-auth-admin", outlet_slug: patan } });
  });
}

test("staff, invitations, permissions, sessions, and device credentials against PostgreSQL", async () => {
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const api = "http://127.0.0.1:" + address.port + "/api/v2";

  type Reply<T> = { status: number; data: T; code?: string };
  type Login = { roleSlug: string; csrfToken: string; outletSlugs: string[]; stationSlugs: string[]; permissions: string[] };
  type Actor = { cookie: string; csrf: string; data: Login };

  async function request<T = unknown>(path: string, options: {
    method?: string; actor?: Actor; body?: unknown; key?: string; bearer?: string;
    omitOrigin?: boolean; omitCsrf?: boolean; expectStatus: number;
  }): Promise<Reply<T> & { response: Response; meta: { pagination: { nextCursor: string | null } } }> {
    const headers = new Headers();
    if (!options.omitOrigin) headers.set("Origin", origin);
    if (options.actor) {
      headers.set("Cookie", options.actor.cookie);
      if (!options.omitCsrf) headers.set("X-CSRF-Token", options.actor.csrf);
    }
    if (options.key) headers.set("Idempotency-Key", options.key);
    if (options.bearer) headers.set("Authorization", "Bearer " + options.bearer);
    if (options.body !== undefined) headers.set("Content-Type", "application/json");

    const response = await fetch(api + path, {
      method: options.method, headers, body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const body = response.status === 204 ? undefined : await readEnvelope<T>(response);
    assert.equal(response.status, options.expectStatus, options.method + " " + path + " " + (body?.code ?? ""));
    return { ...body, status: response.status, response } as Reply<T> & { response: Response; meta: { pagination: { nextCursor: string | null } } };
  }

  async function login(identifier: string, value = password, previous?: Actor): Promise<Actor> {
    const result = await request<Login>("/auth/login", {
      method: "POST", actor: previous, body: { identifier, password: value, rememberDevice: false }, expectStatus: 200,
    });
    const cookie = result.response.headers.get("set-cookie");
    assert.ok(cookie?.includes("HttpOnly"));
    assert.ok(cookie && !cookie.includes("Max-Age"));
    return { cookie: cookie.split(";")[0]!, csrf: result.data.csrfToken, data: result.data };
  }

  const invitePayload = (identifier: string, roleSlug: string, outletSlugs: string[], stationSlugs?: string[]) =>
    ({ identifier, roleSlug, outletSlugs, stationSlugs, expiresAt: new Date(Date.now() + 60_000).toISOString() });

  try {
    await fixtures();

    for (const identifier of [customerEmail, deviceEmail]) {
      await request("/auth/login", { method: "POST", body: { identifier, password }, expectStatus: 401 });
    }
    await request("/auth/login", { method: "POST", omitOrigin: true, body: { identifier: ownerEmail, password }, expectStatus: 403 });
    const oldOwner = await login(ownerEmail);
    const owner = await login("  " + ownerEmail.toUpperCase() + "  ", password, oldOwner);
    await request("/auth/session", { actor: oldOwner, expectStatus: 401 });
    const admin = await login(adminEmail);
    const other = await login(otherEmail);
    assert.deepEqual(admin.data.outletSlugs, [patan]);
    assert.ok(owner.data.permissions.includes("roles.manage"));
    await request("/auth/logout-all", { method: "POST", actor: owner, omitCsrf: true, expectStatus: 403 });

    const roleBody = { name: "Outlet observer", permissions: ["staff.view"] };
    const createRole = () => request<{ slug: string }>("/roles", { method: "POST", actor: owner, key: "test-create-role", body: roleBody, expectStatus: 201 });
    const [role, sameRole] = await Promise.all([createRole(), createRole()]);
    assert.deepEqual(role.data, sameRole.data);
    await request("/roles", { method: "POST", actor: owner, key: "test-create-role", body: { ...roleBody, name: "Different name" }, expectStatus: 409 });
    await request("/roles", { method: "POST", actor: owner, key: "test-banned-role", body: { name: "Escalation", permissions: ["roles.manage"] }, expectStatus: 400 });
    const otherRoles = await request<Array<{ slug: string }>>("/roles", { actor: other, expectStatus: 200 });
    assert.ok(!otherRoles.data.some(({ slug }) => slug === role.data.slug));
    const ownerRoles = await request<Array<{ slug: string; assignable: boolean }>>("/roles", { actor: owner, expectStatus: 200 });
    assert.equal(ownerRoles.data.find(({ slug }) => slug === "role-owner")?.assignable, false);
    assert.equal(ownerRoles.data.find(({ slug }) => slug === "role-platform-admin")?.assignable, false);
    assert.equal(ownerRoles.data.find(({ slug }) => slug === role.data.slug)?.assignable, true);
    const rolePath = "/roles/" + role.data.slug;
    const roleEdit = { name: "Outlet reviewer", permissions: roleBody.permissions, expectedName: roleBody.name, expectedPermissions: roleBody.permissions };
    await request(rolePath, { method: "PUT", actor: other, key: "test-edit-other-role", body: roleEdit, expectStatus: 404 });
    await request("/roles/role-owner", { method: "PUT", actor: owner, key: "test-edit-preset", body: roleEdit, expectStatus: 404 });
    const edit = () => request<{ name: string }>(rolePath, { method: "PUT", actor: owner, key: "test-edit-role", body: roleEdit, expectStatus: 200 });
    assert.equal((await edit()).data.name, roleEdit.name);
    assert.equal((await edit()).data.name, roleEdit.name);
    await request(rolePath, { method: "PUT", actor: owner, key: "test-edit-stale-role", body: roleEdit, expectStatus: 409 });
    const adminRoles = await request<Array<{ slug: string; assignable: boolean }>>("/roles", { actor: admin, expectStatus: 200 });
    assert.equal(adminRoles.data.find(({ slug }) => slug === "role-kitchen")?.assignable, true);
    assert.equal(adminRoles.data.find(({ slug }) => slug === "role-finance")?.assignable, false);
    const rolePage = await request("/roles?limit=1", { actor: owner, expectStatus: 200 });
    assert.ok(rolePage.meta.pagination.nextCursor);
    await request("/roles?cursor=" + rolePage.meta.pagination.nextCursor, { actor: other, expectStatus: 400 });

    await request("/staff/invitations", {
      method: "POST", actor: admin, key: "test-outside-outlet",
      body: invitePayload(memberEmail, "role-cashier", [thamel]), expectStatus: 403,
    });
    await request("/staff/invitations", {
      method: "POST", actor: admin, key: "test-owner-invite",
      body: invitePayload(memberEmail, "role-owner", [patan]), expectStatus: 403,
    });

    const body = invitePayload(memberEmail, "role-kitchen", [patan], [station]);
    const invite = await request<{ inviteToken: string; slug: string }>("/staff/invitations", {
      method: "POST", actor: admin, key: "test-invite-worker", body, expectStatus: 201,
    });
    const sameInvite = await request<{ inviteToken: string }>("/staff/invitations", {
      method: "POST", actor: admin, key: "test-invite-worker", body, expectStatus: 201,
    });
    assert.deepEqual(invite.data, sameInvite.data);
    const storedCommand = await prisma.command_results.findFirstOrThrow({ where: { command_key: "test-invite-worker" } });
    assert.ok(!JSON.stringify(storedCommand.response).includes(invite.data.inviteToken));

    const acceptance = { inviteToken: invite.data.inviteToken, displayName: "Fixture Worker", password };
    const consume = () => fetch(api + "/staff/invitations/accept", {
      method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(acceptance),
    });
    const acceptedReplies = await Promise.all([consume(), consume()]);
    assert.deepEqual(acceptedReplies.map((response) => response.status).sort(), [201, 400]);
    const accepted = (await acceptedReplies.find((response) => response.status === 201)!.json()).data as { slug: string };
    const worker = await login(memberEmail);
    assert.deepEqual(worker.data.stationSlugs, [station]);
    await request("/staff/memberships", { actor: worker, expectStatus: 403 });
    await request("/outlets/" + thamel, { actor: worker, expectStatus: 404 });

    await request("/staff/memberships/" + accepted.slug + "/password-reset", {
      method: "POST", actor: admin, key: "test-admin-reset", expectStatus: 403,
    });
    const reset = await request<{ resetToken: string }>("/staff/memberships/" + accepted.slug + "/password-reset", {
      method: "POST", actor: owner, key: "test-owner-reset", expectStatus: 201,
    });
    await request("/auth/password/reset", {
      method: "POST", body: { resetToken: reset.data.resetToken, newPassword: resetPassword }, expectStatus: 204,
    });
    await request("/auth/password/reset", {
      method: "POST", body: { resetToken: reset.data.resetToken, newPassword: resetPassword }, expectStatus: 400,
    });
    await request("/auth/session", { actor: worker, expectStatus: 401 });
    const resetLogin = await login(memberEmail, resetPassword);
    const secondLogin = await login(memberEmail, resetPassword);
    await request("/auth/password/change", {
      method: "POST", actor: resetLogin,
      body: { currentPassword: resetPassword, newPassword: changedPassword }, expectStatus: 204,
    });
    await request("/auth/session", { actor: secondLogin, expectStatus: 401 });
    const changed = await login(memberEmail, changedPassword);

    const membershipPath = "/staff/memberships/" + accepted.slug;
    await request(membershipPath, {
      method: "PUT", actor: other, key: "test-foreign-membership",
      body: { roleSlug: "role-kitchen", status: "active", outletSlugs: [remote] }, expectStatus: 404,
    });
    await request(membershipPath, {
      method: "PUT", actor: owner, key: "test-change-membership",
      body: { roleSlug: role.data.slug, status: "active", outletSlugs: [patan] }, expectStatus: 200,
    });
    await request("/auth/session", { actor: changed, expectStatus: 401 });
    const custom = await login(memberEmail, changedPassword);
    assert.deepEqual(custom.data.permissions, ["staff.view"]);
    await request("/outlets", { actor: custom, expectStatus: 403 });

    const device = await request<{ enrollmentCode: string; deviceSlug: string }>("/outlets/" + patan + "/device-enrollments", {
      method: "POST", actor: admin, key: "test-kds-enrollment",
      body: { name: "Bar KDS", kind: "kds", stationSlug: station }, expectStatus: 201,
    });
    const credential = await request<{ accessToken: string }>("/devices/credentials", {
      method: "POST", body: { enrollmentCode: device.data.enrollmentCode }, omitOrigin: true, expectStatus: 201,
    });
    await request("/devices/credentials", {
      method: "POST", body: { enrollmentCode: device.data.enrollmentCode }, expectStatus: 401,
    });
    const deviceSession = await request<{ outletSlug: string; stationSlug: string }>("/devices/session", {
      bearer: credential.data.accessToken, expectStatus: 200,
    });
    assert.equal(deviceSession.data.outletSlug, patan);
    assert.equal(deviceSession.data.stationSlug, station);
    await request("/auth/session", { bearer: credential.data.accessToken, expectStatus: 401 });
    const rotated = await request<{ accessToken: string }>("/devices/credentials/rotate", {
      method: "POST", bearer: credential.data.accessToken, expectStatus: 201,
    });
    await request("/devices/session", { bearer: credential.data.accessToken, expectStatus: 401 });
    await request("/outlets/" + patan + "/devices/" + device.data.deviceSlug, { method: "DELETE", actor: admin, expectStatus: 204 });
    await request("/devices/session", { bearer: rotated.data.accessToken, expectStatus: 401 });

    const otherCustom = await login(memberEmail, changedPassword);
    await request("/auth/logout-all", { method: "POST", actor: custom, expectStatus: 204 });
    await request("/auth/session", { actor: otherCustom, expectStatus: 401 });

    const beforeSuspension = await login(memberEmail, changedPassword);
    await request(membershipPath, {
      method: "PUT", actor: owner, key: "test-suspend-member",
      body: { roleSlug: "role-kitchen", status: "suspended", outletSlugs: [patan] }, expectStatus: 200,
    });
    await request("/auth/session", { actor: beforeSuspension, expectStatus: 401 });
    await request("/auth/login", { method: "POST", body: { identifier: memberEmail, password: changedPassword }, expectStatus: 401 });
    await request(membershipPath, {
      method: "PUT", actor: owner, key: "test-activate-member",
      body: { roleSlug: "role-kitchen", status: "active", outletSlugs: [patan] }, expectStatus: 200,
    });
    const reactivated = await login(memberEmail, changedPassword);
    assert.deepEqual(reactivated.data.stationSlugs, [station]);
    await request(membershipPath, {
      method: "PUT", actor: owner, key: "test-remove-member",
      body: { roleSlug: "role-kitchen", status: "removed", outletSlugs: [] }, expectStatus: 200,
    });
    await request("/auth/session", { actor: reactivated, expectStatus: 401 });
    await request(membershipPath, {
      method: "PUT", actor: owner, key: "test-restore-removed-member",
      body: { roleSlug: "role-kitchen", status: "active", outletSlugs: [patan] }, expectStatus: 409,
    });
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await prisma.$disconnect();
  }
});
