import assert from "node:assert/strict";
import { test } from "node:test";
import { offsetPageQuery, offsetPaginationMeta, pageQuery, pageResult } from "@/shared/http/pagination";
import { validationError } from "@/error/validation.error";
import { z } from "zod";

test("pagination preserves scoped cursors and defines empty and out-of-range pages", () => {
  assert.deepEqual(offsetPageQuery({}), { page: 1, limit: 20, skip: 0 });
  assert.throws(() => offsetPageQuery({ page: 0, limit: 101 }));
  assert.deepEqual(offsetPaginationMeta({ page: 2, limit: 20, total: 0 }), {
    page: 2, limit: 20, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: true,
  });
  const { meta } = pageResult([{ slug: "item-one" }, { slug: "item-two" }], 1, "business-one");
  assert.equal(pageQuery({ cursor: meta.pagination.nextCursor }, "business-one").after, "item-one");
  assert.throws(() => pageQuery({ cursor: meta.pagination.nextCursor }, "business-two"));
});

test("nested validation identifies the field without returning the submitted value", () => {
  const result = z.object({ items: z.array(z.object({ quantity: z.number() })) })
    .safeParse({ items: [{ quantity: "secret-fixture" }] });
  assert.equal(result.success, false);
  if (result.success) return;
  const error = validationError(result.error);
  assert.equal(error.errors?.[0]?.field, "items.0.quantity");
  assert.equal(error.errors?.[0]?.code, "INVALID_TYPE");
  assert.doesNotMatch(JSON.stringify(error.errors), /secret-fixture/);
});
