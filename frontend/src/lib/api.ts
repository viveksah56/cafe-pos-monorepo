import axios from "axios";
import { parseApiResponse } from "../shared/api/response-parser.ts";
import { ApiError, normalizeApiError } from "./api-error.ts";

const configuredOrigin = import.meta.env.VITE_CAFE_POS_API_ORIGIN?.trim();
if (configuredOrigin && !/^https?:\/\/[^\s/?#@\\]+\/?$/i.test(configuredOrigin)) {
  throw new Error("Configure a valid Cafe POS API origin.");
}
const apiOrigin = configuredOrigin ? new URL(configuredOrigin) : undefined;
if (apiOrigin && import.meta.env.PROD && apiOrigin.protocol !== "https:") {
  throw new Error("Configure an HTTPS Cafe POS API origin.");
}

export const api = axios.create({
  baseURL: apiOrigin ? `${apiOrigin.origin}/api/v2` : "/api/v2",
  withCredentials: Boolean(apiOrigin),
  timeout: 8000,
});

api.interceptors.response.use((response) => {
  if (response.status === 204 || response.status === 304 || response.config.method === "head" ||
    response.config.responseType === "blob" || response.config.responseType === "arraybuffer") return response;
  const envelope = parseApiResponse(response.data);
  if (!envelope?.status.success) {
    const ref = response.headers["x-request-id"];
    throw new ApiError("Unexpected response from Cafe POS.", "INVALID_API_RESPONSE", response.status,
      typeof ref === "string" ? ref : undefined);
  }
  return response;
}, async (error: unknown) => { throw await normalizeApiError(error); });

export function hasStatus(error: unknown, status: number) {
  return error instanceof ApiError && error.httpStatus === status;
}

import enCommon from "../locales/en/common.json" with { type: "json" };

const friendlyErrors: Record<string, string> = enCommon.errors;

export function errorMessage(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) return fallback;
  return friendlyErrors[error.code] ?? error.message;
}
