import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildOtpAuthUri,
  computeTotpCode,
  generateTotpSecret,
  verifyTotpCode,
} from "@/modules/auth/mfa/services/totp.service";
import {
  generatePlaintextRecoveryCodes,
  normalizeRecoveryCode,
} from "@/modules/auth/mfa/services/recovery-codes.service";

test("generates RFC 6238 TOTP codes, verifies within tolerance, and blocks replay", () => {
  const secret = generateTotpSecret();
  const uri = buildOtpAuthUri("owner@example.test", secret);
  assert.ok(uri.startsWith("otpauth://totp/"));

  const nowMs = 1_796_325_000_000;
  const step = Math.floor(nowMs / 1000 / 30);
  const code = computeTotpCode(secret, step);
  assert.equal(code.length, 6);

  const first = verifyTotpCode({ secret, code, nowMs });
  assert.equal(first.valid, true);
  assert.equal(first.timeStep, step);

  // Replaying the same time step must be rejected.
  const replay = verifyTotpCode({ secret, code, nowMs, lastUsedTimeStep: step });
  assert.equal(replay.valid, false);
});

test("generates formatted single-use recovery codes", () => {
  const codes = generatePlaintextRecoveryCodes(8);
  assert.equal(codes.length, 8);
  assert.equal(new Set(codes).size, 8);
  for (const code of codes) {
    assert.match(code, /^[A-Z0-9]{5}-[A-Z0-9]{5}$/);
    assert.equal(normalizeRecoveryCode(code).length, 10);
  }
});
