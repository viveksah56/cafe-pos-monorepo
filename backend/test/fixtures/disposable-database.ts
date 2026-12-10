export function requireDisposableDatabase() {
  const url = new URL(process.env.AUTH_TEST_DATABASE_URL ?? "postgresql://invalid/invalid");
  if (!["postgres:", "postgresql:"].includes(url.protocol) ||
      !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
      !/^\/cafe_pos_auth_test_\d+$/.test(url.pathname)) {
    throw new Error("This suite requires a disposable local database created by scripts/test-postgres.mjs.");
  }
  return url.href;
}
