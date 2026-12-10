import type { ApiPagination } from "./pagination.types.js";

export interface ApiFieldError {
  field?: string;
  code: string;
  message: string;
}

export interface ApiMeta {
  timestamp: string;
  requestId: string;
  pagination?: ApiPagination;
}

export interface ApiSuccessStatus {
  success: true;
  code: string;
  message: string;
}

export interface ApiErrorStatus {
  success: false;
  code: string;
  message: string;
  errors?: ApiFieldError[];
}

export interface ApiSuccessResponse<T, M extends object = object> {
  data: T;
  status: ApiSuccessStatus;
  meta: ApiMeta & M;
}

export interface ApiErrorResponse {
  data: null;
  status: ApiErrorStatus;
  meta: ApiMeta;
}

export type ApiResponse<T, M extends object = object> =
  | ApiSuccessResponse<T, M>
  | ApiErrorResponse;
