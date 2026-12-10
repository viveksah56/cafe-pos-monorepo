import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const featuresRoot = path.resolve(import.meta.dirname, "../src/features");

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

test("no pages or presentation components call the shared Axios client directly", () => {
  const files = walk(featuresRoot).filter((f) => f.includes(`${path.sep}pages${path.sep}`) || f.includes(`${path.sep}components${path.sep}`));
  const offenders: string[] = [];
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    if (/\bapi\.(get|post|put|patch|delete|request)\b/.test(content)) {
      offenders.push(path.relative(featuresRoot, file));
    }
  }
  assert.deepEqual(offenders, [], `Found direct api.* calls in pages/components: ${offenders.join(", ")}`);
});

test("all modular feature API files exist", () => {
  const required = [
    "auth/api/auth.api.ts",
    "customers/api/customers.api.ts",
    "delivery/api/delivery.api.ts",
    "platform/dashboard/api/dashboard.api.ts",
    "platform/businesses/api/businesses.api.ts",
    "platform/directory/api/directory.api.ts",
    "platform/finance/api/finance.api.ts",
    "platform/integrations/api/integrations.api.ts",
    "platform/operations/api/operations.api.ts",
    "platform/security/api/security.api.ts",
    "platform/settings/api/settings.api.ts",
    "platform/support/api/support.api.ts",
  ];
  for (const rel of required) {
    assert.equal(fs.existsSync(path.join(featuresRoot, rel)), true, `Missing API module: ${rel}`);
  }
});
