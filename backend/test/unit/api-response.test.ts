import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import express from "express";
import { readEnvelope } from "../response-fixture.js";
import { AppError } from "@/error/app.error";
import { handleError } from "@/error/error-handler";
import { requestContext } from "@/middleware/request-context.middleware";
import { respond } from "@/shared/http/api-response";
import type { PaginationMeta } from "@/shared/http/pagination.types";

test("response helpers preserve null, primitives, creation and pagination", async () => {
  const app = express();
  app.use(requestContext);
  app.get("/accepted", (_req, res) => { respond.accepted(res, { data: null }); });
  app.post("/created", (_req, res) => { respond.created(res, { data: false }); });
  app.get("/empty", (_req, res) => {
    respond.paginated(res, { data: [], pagination: { page: 3, limit: 20, total: 0 } });
  });
  app.get("/private", () => { throw new AppError(500, "INTERNAL_ERROR", "private-body", { expose: false }); });
  app.use(handleError);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const base = `http://127.0.0.1:${address.port}`;
    const accepted = await fetch(base + "/accepted");
    assert.equal(accepted.status, 202);
    const queued = await readEnvelope(accepted);
    assert.equal(queued.code, "ACCEPTED");
    assert.equal(queued.data, null);
    const created = await fetch(base + "/created", { method: "POST" });
    assert.equal(created.status, 201);
    assert.equal((await readEnvelope(created)).data, false);
    const empty = await readEnvelope(await fetch(base + "/empty"));
    assert.deepEqual(empty.data, []);
    assert.deepEqual(empty.meta.pagination, {
      page: 3, limit: 20, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: true,
    } satisfies PaginationMeta);
    assert.notEqual(empty.meta.requestId, queued.meta.requestId);
    const failure = await readEnvelope(await fetch(base + "/private"));
    assert.notEqual(failure.status.message, "private-body");
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
