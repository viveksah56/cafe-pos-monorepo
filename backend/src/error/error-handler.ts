import type { ErrorRequestHandler } from "express";
import { respond } from "@/shared/http/api-response";
import { normalizeError } from "@/error/error-normalizer";
import { getPrismaErrorCode } from "@/error/prisma.error";
import { logger } from "@/infrastructure/logger/logger";

export const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const { status, code, title, errors, expose } = normalizeError(error);
  const requestId = res.locals.requestRef;
  if (status >= 500) {
    const databaseCode = getPrismaErrorCode(error);
    logger.error("http.request_failed", {
      requestId,
      requestRef: requestId,
      status,
      code,
      ...(databaseCode ? { databaseCode } : {}),
    });
  }
  respond.error(res, status, {
    code,
    message: expose ? title : "The request could not be completed",
    ...(expose && errors?.length ? { errors } : {}),
  });
};
