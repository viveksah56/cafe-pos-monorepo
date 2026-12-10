import { z } from "zod";
import type { PaginationMeta } from "./pagination.types.js";
import { Problem } from "@/error/app.error";
import { parseInput, slugSchema } from "@/shared/validation/input";

const pagingSchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.string().max(2048).optional(),
});
const cursorSchema = z.object({ scope: z.string(), after: slugSchema });

export function pageQuery(input: unknown, scope: string) {
  const { limit, cursor } = parseInput(pagingSchema, input, "Invalid page options");
  if (cursor === undefined) return { limit, after: undefined };
  try {
    const decoded = cursorSchema.parse(JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")));
    if (decoded.scope === scope) return { limit, after: decoded.after };
  } catch {
    // Share the same response for malformed and out-of-scope cursors.
  }
  throw new Problem(400, "INVALID_CURSOR", "Invalid page cursor");
}

export function pageResult<T extends { slug: string }>(items: T[], limit: number, scope: string) {
  const data = items.slice(0, limit);
  const last = data.at(-1);
  const nextCursor = items.length > limit && last
    ? Buffer.from(JSON.stringify({ scope, after: last.slug })).toString("base64url")
    : null;
  return { data, meta: { pagination: { limit, nextCursor } } };
}

const offsetOptions = z.object({
  page: z.coerce.number().int().min(1).max(Number.MAX_SAFE_INTEGER).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export function offsetPageQuery(input: unknown) {
  const { page, limit } = parseInput(offsetOptions, input, "Invalid page options");
  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(skip)) throw new Problem(400, "INVALID_PAGE", "The page offset is too large");
  return { page, limit, skip };
}

export function offsetPaginationMeta({ page, limit, total }: Pick<PaginationMeta, "page" | "limit" | "total">): PaginationMeta {
  offsetPageQuery({ page, limit });
  if (!Number.isSafeInteger(total) || total < 0) throw new Error("Invalid pagination total");
  const totalPages = Math.ceil(total / limit);
  return { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPreviousPage: page > 1 };
}
