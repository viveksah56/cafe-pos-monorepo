import assert from "node:assert/strict";
import { test } from "node:test";
import { redactAuditValue } from "@/modules/audit/services/audit.service";
import { computeArchiveChecksum } from "@/modules/audit/archival/services/archive.service";
import { sanitizeCsvCell } from "@/modules/audit/exports/services/export.service";

test("redacts sensitive credentials in nested audit metadata", () => {
  const redacted = redactAuditValue({
    outlet: "patan",
    secretKey: "super-secret",
    nested: { apiToken: "tok-123", password: "pw", safeField: "ok" },
  }) as Record<string, unknown>;
  assert.equal(redacted.outlet, "patan");
  assert.equal(redacted.secretKey, "[REDACTED]");
  assert.deepEqual(redacted.nested, { apiToken: "[REDACTED]", password: "[REDACTED]", safeField: "ok" });
});

test("computes deterministic archive checksums and sanitizes CSV formulas", () => {
  const sum1 = computeArchiveChecksum([{ slug: "a-1", action: "auth.login", createdAt: "2026-12-04T00:00:00.000Z" }]);
  const sum2 = computeArchiveChecksum([{ slug: "a-1", action: "auth.login", createdAt: "2026-12-04T00:00:00.000Z" }]);
  assert.equal(sum1, sum2);
  assert.equal(sum1.length, 64);
  assert.equal(sanitizeCsvCell("=cmd|'/C calc'!A0"), "\"'=cmd|'/C calc'!A0\"");
});
