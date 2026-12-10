import assert from "node:assert/strict";
import type { ApiResponse } from "@/shared/http/api-response.types";

export function inspectEnvelope<T>(response: Response, body: ApiResponse<T>) {
  assert.deepEqual(Object.keys(body).sort(), ["data", "meta", "status"]);
  assert.equal(body.meta.requestId, response.headers.get("X-Request-Id"));
  assert.equal(body.meta.requestId, response.headers.get("X-Request-Ref"));
  assert.ok(Number.isFinite(Date.parse(body.meta.timestamp)));
  assert.equal(body.status.success, response.ok);
  assert.equal(typeof body.status.code, "string");
  assert.equal(typeof body.status.message, "string");
  if (!body.status.success) assert.equal(body.data, null);
  return { ...body, code: body.status.code, data: body.data as T };
}

export async function readEnvelope<T>(response: Response) {
  return inspectEnvelope<T>(response, await response.json());
}
