import { startFixture } from "./web-fixture.js";

const origin = new URL(process.env.E2E_WEB_URL ?? "http://127.0.0.1:4175");
const api = new URL(process.env.E2E_API_URL ?? "http://127.0.0.1:4301");
for (const url of [origin, api]) {
  if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.port || url.origin + "/" !== url.href) {
    throw new Error("Use an explicit loopback HTTP origin for each browser test service.");
  }
}
const fixture = await startFixture(origin.origin, process.env.E2E_TEST_PASSWORD ?? "");
// Keep browser fixtures deterministic. Contract tests can change verified responses in-process.
fixture.setKhalti("timeout");
fixture.setEsewa("COMPLETE", "240.00");
const server = fixture.app.listen(Number(api.port), "127.0.0.1");
server.on("error", () => process.exit(1));
server.once("listening", () => process.send?.("ready"));
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => server.close(() => { void fixture.prisma.$disconnect(); }));
}
