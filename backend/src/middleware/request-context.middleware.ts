import { randomUUID } from "node:crypto";
import { logger } from "@/infrastructure/logger/logger";
import type { RequestHandler } from "express";

export const requestContext: RequestHandler = (req, res, next) => {
  const requestRef = "req-" + randomUUID();
  res.locals.requestRef = requestRef;
  res.set({ "X-Request-Id": requestRef, "X-Request-Ref": requestRef, "Cache-Control": "no-store" });
  if (process.env.NODE_ENV === "production") {
    const start = performance.now();
    res.once("finish", () => logger.info("http.request", {
      requestId: requestRef,
      method: req.method,
      route: typeof req.route?.path === "string" ? req.route.path : "unmatched",
      status: res.statusCode,
      durationMs: Math.round(performance.now() - start),
    }));
  }
  next();
};
