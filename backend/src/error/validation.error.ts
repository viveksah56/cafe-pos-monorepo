import type { ZodError } from "zod";
import { Problem } from "./app.error.js";
import { ErrorCodes } from "./error.codes.js";

const messages: Record<string, string> = {
  invalid_type: "Value has an invalid type or is missing",
  too_small: "Value is below the minimum or too short",
  too_big: "Value exceeds the maximum or is too long",
  invalid_format: "Value has an invalid format",
  not_multiple_of: "Value is not an allowed multiple",
  unrecognized_keys: "Object contains unsupported fields",
  invalid_union: "Value does not match an allowed option",
  invalid_value: "Value is not an allowed option",
  invalid_key: "Object contains an invalid key",
  invalid_element: "Collection contains an invalid element",
  custom: "Value failed a validation rule",
};

export function validationError(error: ZodError, message = "Invalid request data", code: string = ErrorCodes.INVALID_INPUT) {
  return new Problem(400, code, message, {
    cause: error,
    errors: error.issues.slice(0, 50).map((issue) => {
      const safePath = issue.path.every((part) =>
        typeof part === "number" || (typeof part === "string" && /^[a-z][a-z0-9_-]{0,63}$/i.test(part)));
      return {
        ...(safePath && issue.path.length ? { field: issue.path.join(".").slice(0, 180) } : {}),
        code: issue.code.toUpperCase(),
        message: messages[issue.code] ?? "Value is invalid",
      };
    }),
  });
}
