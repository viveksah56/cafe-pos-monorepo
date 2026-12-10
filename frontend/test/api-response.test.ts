import assert from "node:assert/strict";
import { test } from "node:test";
import axios from "axios";
import { parseApiResponse } from "../src/shared/api/response-parser.ts";
import { ApiError, fieldErrorMessage, normalizeApiError } from "../src/lib/api-error.ts";

const meta = { timestamp: "2026-11-29T01:44:00.000Z", requestId: "req-test" };
test("preserves cursor metadata and separates a pending payment from HTTP success", () => {
  const body = {
    data: { state: "pending" },
    status: { success: true, code: "PAYMENT_PENDING", message: "Pending" },
    meta: { ...meta, pagination: { limit: 20, nextCursor: "next" } },
  };
  assert.deepEqual(parseApiResponse(body), body);
  assert.equal(parseApiResponse({ ...body, error: "unexpected" }), null);
});
test("normalizes field and authorization errors and preserves cancellations", async () => {
  const error = Object.assign(new axios.AxiosError(), {
    response: {
      status: 401,
      data: { data: null, status: { success: false, code: "SESSION_REQUIRED", message: "Sign in",
        errors: [{ field: "identifier", code: "INVALID_FORMAT", message: "Invalid email" }] }, meta },
    },
  });
  const normalized = await normalizeApiError(error);
  assert.ok(normalized instanceof ApiError);
  assert.equal(normalized.httpStatus, 401);
  assert.equal(normalized.requestId, "req-test");
  assert.equal(fieldErrorMessage(normalized, "identifier"), "Invalid email");
  const canceled = new axios.CanceledError();
  assert.equal(await normalizeApiError(canceled), canceled);
});

test("rejects mixed pagination, missing payloads and invalid error payloads", () => {
  const status = { success: true, code: "SUCCESS", message: "OK" };
  assert.equal(parseApiResponse({ status, meta }), null);
  assert.equal(parseApiResponse({ status, meta: { ...meta, pagination: { limit: 20, nextCursor: null, page: 1 } }, data: [] }), null);
  assert.equal(parseApiResponse({ status: { ...status, success: false }, meta, data: [] }), null);
  assert.equal(parseApiResponse({ status, meta, data: null })?.data, null);
});

test("preserves the tax policy and fiscal snapshot error codes", async () => {
  for (const code of ["TAX_POLICY_NOT_APPROVED", "FISCAL_SNAPSHOT_REQUIRED"]) {
    const source = Object.assign(new axios.AxiosError(), {
      response: { status: 409, data: { data: null, status: { success: false, code, message: "Approval required" }, meta } },
    });
    const error = await normalizeApiError(source);
    assert.ok(error instanceof ApiError);
    assert.equal(error.code, code);
    assert.equal(error.httpStatus, 409);
  }
});
