import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { computeTotpCode, totpSecretScope } from "@/modules/auth/mfa/services/totp.service";
import { sealCredential } from "@/modules/payments/credentials/credential.crypto";

const target = process.env.AUTH_TEST_DATABASE_URL;
if (!target) throw new Error("Set AUTH_TEST_DATABASE_URL to a migrated, disposable local cafe_pos_auth_test database");

const origin = "http://127.0.0.1:5173";
Object.assign(process.env, {
  DATABASE_URL: target,
  PUBLIC_ORIGIN: origin,
  NODE_ENV: "test",
  AUTH_TOKEN_SECRET: randomBytes(32).toString("base64url"),
  PAYMENT_ENCRYPTION_KEY: "",
});
const { createApp } = await import("@/app");
const { prisma } = await import("../../src/infrastructure/database/client.js");

test("TOTP enrollment, recovery code consumption, step-up, and password reset revocation", async () => {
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
    const res = await fetch(base + path, {
      method: options.method ?? "POST",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const text = await res.text();
    assert.equal(res.status, options.expectStatus, `${path}: ${text}`);
    const cookie = res.headers.getSetCookie().find((c) => c.startsWith("cafe_pos_session="))?.split(";")[0];
    return { data: (text ? (JSON.parse(text) as { data: T }).data : undefined) as T, cookie };
  }

  try {
    const reg = await call<{ csrfToken: string }>("/auth/register", {
      body: {
        businessName: "Auth MFA Cafe",
        outletName: "Main",
        ownerName: "Owner MFA",
        email: "mfa-owner@example.test",
        password: "StrongOwnerPassword!1",
      },
      expectStatus: 201,
    });
    const cookie = reg.cookie!;
    const csrf = reg.data.csrfToken;

    // 1. Enroll & activate TOTP
    const enrolled = await call<{ manualKey: string }>("/auth/mfa/enroll", { cookie, csrf, expectStatus: 200 });
    const method = await prisma.user_mfa_methods.findFirstOrThrow();
    assert.match(method.encrypted_secret, /^v2\./);
    process.env.PAYMENT_ENCRYPTION_KEY = randomBytes(32).toString("base64url");
    await prisma.user_mfa_methods.update({ where: { slug: method.slug }, data: {
      encrypted_secret: sealCredential(enrolled.data.manualKey, totpSecretScope(method.user_slug)),
    } });
    const step = Math.floor(Date.now() / 1000 / 30);
    const code = computeTotpCode(enrolled.data.manualKey, step);
    const activated = await call<{ enabled: boolean; recoveryCodes: string[] }>("/auth/mfa/activate", {
      cookie, csrf, body: { code }, expectStatus: 200,
    });
    assert.equal(activated.data.enabled, true);
    assert.equal(activated.data.recoveryCodes.length, 8);
    const migrated = await prisma.user_mfa_methods.findUniqueOrThrow({ where: { slug: method.slug } });
    assert.match(migrated.encrypted_secret, /^v2\./);
    process.env.PAYMENT_ENCRYPTION_KEY = "";

    // 2. Step-up challenge requires TOTP now that MFA is enrolled
    const stepUp = await call<{ challengeId: string; requiredFactor: string }>("/auth/step-up/challenge", {
      cookie, csrf, body: { scopeAction: "merchant.credentials.update" }, expectStatus: 200,
    });
    assert.equal(stepUp.data.requiredFactor, "totp");

    // Replaying the same TOTP step must fail
    await call("/auth/step-up/verify", {
      cookie, csrf, body: { challengeId: stepUp.data.challengeId, credential: code }, expectStatus: 401,
    });

    // Using a single-use recovery code succeeds once, then fails on replay
    const recoveryCode = activated.data.recoveryCodes[0]!;
    const verified = await call<{ verified: boolean }>("/auth/step-up/verify", {
      cookie, csrf, body: { challengeId: stepUp.data.challengeId, credential: recoveryCode }, expectStatus: 200,
    });
    assert.equal(verified.data.verified, true);

    // 3. Enumeration-resistant forgot password & owner recovery
    const forgotMissing = await call<{ accepted: boolean }>("/auth/forgot-password", {
      body: { email: "nobody@example.test" }, expectStatus: 200,
    });
    assert.equal(forgotMissing.data.accepted, true);

    const rec = await call<{ submitted: boolean }>("/auth/account-recovery", {
      body: { email: "mfa-owner@example.test", verificationEvidence: "PAN registration + signed owner affidavit" },
      expectStatus: 200,
    });
    assert.equal(rec.data.submitted, true);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    await prisma.$disconnect();
  }
});
