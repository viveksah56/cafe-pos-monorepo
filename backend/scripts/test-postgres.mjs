import { randomInt } from "node:crypto";
import { spawnSync } from "node:child_process";

const suites = [
  "test:auth", "test:tenant", "test:counter", "test:audit", "test:security",
  "test:subscription", "test:entitlements", "test:mfa-recovery", "test:ux001",
  "test:contract",
];
const requested = process.argv.slice(2);
const optionalSuites = ["test:web", "test:load"];
if (requested.some((suite) => !suites.includes(suite) && !optionalSuites.includes(suite))) {
  throw new Error("Select a supported integration suite");
}
const base = new URL(process.env.DATABASE_URL ?? "");
if (!["postgres:", "postgresql:"].includes(base.protocol) ||
    !["127.0.0.1", "localhost", "[::1]"].includes(base.hostname)) {
  throw new Error("The integration runner requires a local PostgreSQL URL");
}
const server = {
  PGHOST: process.env.TEST_PGADMIN_HOST ?? base.hostname.replace(/^\[|\]$/g, ""),
  PGPORT: base.port || "5432",
};
const admin = process.env.TEST_PGADMIN_HOST ? { ...process.env, ...server } : {
  ...process.env, ...server, PGUSER: decodeURIComponent(base.username), PGPASSWORD: decodeURIComponent(base.password),
};
delete admin.DATABASE_URL;
delete admin.AUTH_TEST_DATABASE_URL;
const run = (program, args, env) => spawnSync(program, args, { env, stdio: "inherit" }).status === 0;

for (const suite of requested.length ? requested : suites) {
  const name = `cafe_pos_auth_test_${Date.now()}${randomInt(1000, 10_000)}`;
  const url = new URL(base);
  url.pathname = "/" + name;
  const env = { ...process.env, DATABASE_URL: url.href, AUTH_TEST_DATABASE_URL: url.href };
  if (!run("createdb", ["--owner", decodeURIComponent(base.username), name], admin)) {
    process.exitCode = 1;
    break;
  }
  try {
    if (!run("npm", ["run", "db:migrate"], env) || !run("npm", ["run", suite], env)) {
      process.exitCode = 1;
    }
  } finally {
    if (!run("dropdb", [name], admin)) process.exitCode = 1;
  }
}
