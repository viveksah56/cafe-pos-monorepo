import type { ApiErrorStatus } from "./api-error.types.ts";
import type { ApiPagination, CursorPaginationMeta } from "./pagination.types.ts";

export interface ApiMeta {
  timestamp: string;
  requestId: string;
  pagination?: ApiPagination;
}

export interface ApiSuccessResponse<T, M extends object = object> {
  data: T;
  status: { success: true; code: string; message: string };
  meta: ApiMeta & M;
}

export interface ApiErrorResponse {
  data: null;
  status: ApiErrorStatus;
  meta: ApiMeta;
}

export type ApiResponse<T, M extends object = object> = ApiSuccessResponse<T, M> | ApiErrorResponse;
export type CursorPage<T, M extends object = object> = ApiSuccessResponse<T[], M & { pagination: CursorPaginationMeta }>;
