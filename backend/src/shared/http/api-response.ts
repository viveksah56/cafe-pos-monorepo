import type { Response } from "express";
import type { ApiErrorResponse, ApiErrorStatus, ApiMeta, ApiSuccessResponse } from "./api-response.types.js";
import { offsetPaginationMeta } from "./pagination.js";
import type { PaginationMeta } from "./pagination.types.js";
import { ResponseCodes } from "./response.codes.js";

type SuccessOptions<T, M extends object> = {
  data: T & ({} | null);
  code?: string;
  message?: string;
  meta?: M & { pagination?: ApiMeta["pagination"]; timestamp?: never; requestId?: never };
};

function metadata(res: Response): ApiMeta {
  return { timestamp: new Date().toISOString(), requestId: res.locals.requestRef };
}

function writeSuccess<T, M extends object>(
  res: Response, options: SuccessOptions<T, M>, httpStatus: number, defaultCode: string, defaultMessage: string,
) {
  const { data, code = defaultCode, message = defaultMessage, meta } = options;
  if (data === undefined) throw new TypeError("An API success requires a JSON payload or null");
  if (res.locals.legacyApiResponse) {
    const { pagination, ...details } = meta ?? {};
    const cursor = pagination && "nextCursor" in pagination ? { nextCursor: pagination.nextCursor } : {};
    const legacyMeta = { ...details, ...cursor };
    return res.status(httpStatus).json({ data, ...(Object.keys(legacyMeta).length ? { meta: legacyMeta } : {}) });
  }
  const body: ApiSuccessResponse<T, M> = {
    data,
    status: { success: true, code, message },
    meta: { ...meta, ...metadata(res) } as ApiMeta & M,
  };
  return res.status(httpStatus).json(body);
}

export const respond = {
  success<T, M extends object>(res: Response, options: SuccessOptions<T, M>) {
    return writeSuccess(res, options, 200, ResponseCodes.SUCCESS, "Request completed successfully");
  },
  created<T, M extends object>(res: Response, options: SuccessOptions<T, M>) {
    return writeSuccess(res, options, 201, ResponseCodes.CREATED, "Resource created");
  },
  accepted<T, M extends object>(res: Response, options: SuccessOptions<T, M>) {
    return writeSuccess(res, options, 202, ResponseCodes.ACCEPTED, "Request accepted");
  },
  paginated<T, M extends object>(
    res: Response, options: SuccessOptions<T[], M> & { pagination: Pick<PaginationMeta, "page" | "limit" | "total"> },
  ) {
    const { pagination, ...result } = options;
    return respond.success(res, { ...result, meta: { ...result.meta, pagination: offsetPaginationMeta(pagination) } });
  },
  error(res: Response, httpStatus: number, status: Omit<ApiErrorStatus, "success">) {
    if (res.locals.legacyApiResponse) {
      return res.status(httpStatus).type("application/problem+json").json({
        type: "about:blank", title: status.message, status: httpStatus, code: status.code, requestRef: res.locals.requestRef,
      });
    }
    const body: ApiErrorResponse = { data: null, status: { ...status, success: false }, meta: metadata(res) };
    return res.status(httpStatus).json(body);
  },
};
