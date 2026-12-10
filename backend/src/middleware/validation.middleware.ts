import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";
import { idempotencySchema, parseInput } from "@/shared/validation/input";

export function validateBody<T>(schema: z.ZodType<T>, title = "Invalid request data") {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = parseInput(schema, req.body, title);
    res.locals.validatedBody = parsed;
    next();
  };
}

export function validateQuery<T>(schema: z.ZodType<T>, title = "Invalid query parameters") {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = parseInput(schema, req.query, title);
    res.locals.validatedQuery = parsed;
    next();
  };
}

export function requireIdempotencyKey(req: Request, res: Response, next: NextFunction) {
  res.locals.idempotencyKey = parseInput(
    idempotencySchema,
    req.get("Idempotency-Key"),
    "A valid Idempotency-Key is required",
  );
  next();
}
