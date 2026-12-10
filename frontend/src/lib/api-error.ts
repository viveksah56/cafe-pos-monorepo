import axios from "axios";
import { parseApiResponse } from "../shared/api/response-parser.ts";
import type { ApiFieldError } from "../shared/api/api-error.types.ts";

export class ApiError extends Error {
  readonly code: string;
  readonly httpStatus?: number;
  readonly requestId?: string;
  readonly errors?: ApiFieldError[];

  constructor(message: string, code: string, httpStatus?: number, requestId?: string, errors?: ApiFieldError[]) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.httpStatus = httpStatus;
    this.requestId = requestId;
    this.errors = errors;
  }
}

export async function normalizeApiError(error: unknown): Promise<unknown> {
  if (!axios.isAxiosError(error) || axios.isCancel(error)) return error;
  const { response } = error;
  if (!response) {
    return error.code === "ECONNABORTED" || error.code === "ETIMEDOUT"
      ? new ApiError("The request took too long. Try again.", "REQUEST_TIMEOUT")
      : new ApiError("Could not reach the Cafe POS service.", "NETWORK_ERROR");
  }
  let body: unknown = response.data;
  if (typeof Blob !== "undefined" && body instanceof Blob && body.type.includes("json") && body.size <= 65_536) {
    try { body = JSON.parse(await body.text()) as unknown; } catch { body = null; }
  }
  const parsed = parseApiResponse(body);
  if (parsed && !parsed.status.success) {
    return new ApiError(parsed.status.message, parsed.status.code, response.status, parsed.meta.requestId, parsed.status.errors);
  }
  const ref = response.headers["x-request-id"] ?? response.headers["x-request-ref"];
  return new ApiError("Unexpected response from Cafe POS.", "INVALID_API_RESPONSE", response.status,
    typeof ref === "string" ? ref : undefined);
}

export function apiErrorCode(error: unknown): string | undefined {
  return error instanceof ApiError ? error.code : undefined;
}

export function fieldErrorMessage(error: unknown, field: string): string | undefined {
  return error instanceof ApiError ? error.errors?.find((issue) => issue.field === field)?.message : undefined;
}
