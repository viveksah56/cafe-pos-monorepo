import { z } from "zod";
import type { ApiResponse } from "./api-response.types.ts";

const positive = z.number().int().positive();
const count = z.number().int().nonnegative();

const pagination = z.union([
  z.strictObject({ limit: positive, nextCursor: z.string().nullable() }),
  z.strictObject({ page: positive, limit: positive, total: count, totalPages: count,
    hasNextPage: z.boolean(), hasPreviousPage: z.boolean() }),
]);

const meta = z.looseObject({
  timestamp: z.iso.datetime(),
  requestId: z.string().min(1),
  pagination: pagination.optional(),
});

const statusFields = { code: z.string().min(1), message: z.string().min(1) };
const fieldError = z.object({ field: z.string().optional(), code: z.string().min(1), message: z.string().min(1) });
const envelope = z.strictObject({
  data: z.json(),
  status: z.discriminatedUnion("success", [
    z.strictObject({ ...statusFields, success: z.literal(true) }),
    z.strictObject({ ...statusFields, success: z.literal(false), errors: z.array(fieldError).optional() }),
  ]),
  meta,
});

export function parseApiResponse(value: unknown): ApiResponse<unknown> | null {
  const parsed = envelope.safeParse(value);
  if (!parsed.success) return null;
  const body = parsed.data;
  if (body.status.success) return { ...body, status: body.status };
  return body.data === null ? { ...body, data: null, status: body.status } : null;
}
