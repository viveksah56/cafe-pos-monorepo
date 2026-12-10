import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { sealCredential, openCredential, credentialScope } from "@/modules/payments/credentials/credential.crypto";
import { AppError, normalizeError, Problem } from "@/error/index";

test("credentials are encrypted and bound to outlet and provider", () => {
    process.env.PAYMENT_ENCRYPTION_KEY = randomBytes(32).toString("base64url");
    const scope = credentialScope("outlet-a", "esewa", "sandbox", "merchant-a");
    const sealed = sealCredential("secret-fixture", scope);
    assert.notEqual(sealed, sealCredential("secret-fixture", scope));
    assert.equal(openCredential(sealed, scope), "secret-fixture");
    assert.throws(() => openCredential(sealed, credentialScope("outlet-b", "esewa", "sandbox", "merchant-a")), AppError);
    assert.throws(() => openCredential("legacy-plaintext", scope), AppError);
});
test("unexpected errors do not expose secrets", () => {
    const normalized = normalizeError(new Error("secret-fixture"));
    assert.equal(normalized.status, 500);
    assert.ok(!normalized.title.includes("secret-fixture"));
    assert.equal(normalizeError(new Problem(409, "TEST_CONFLICT", "Conflict")).code, "TEST_CONFLICT");
});