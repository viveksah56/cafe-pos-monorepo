import { ZodError } from "zod";
import { AppError, Problem } from "@/error/app.error";
import { ErrorCodes } from "./error.codes.js";
import { validationError } from "./validation.error.js";
import { normalizePrismaError } from "@/error/prisma.error";

export function normalizeError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError) return validationError(error);

  const databaseError = normalizePrismaError(error);
  if (databaseError) return databaseError;

  if (error instanceof Error && "type" in error) {
    if (error.type === "entity.parse.failed") return new Problem(400, ErrorCodes.INVALID_JSON, "Invalid JSON request");
    if (error.type === "entity.too.large") return new Problem(413, ErrorCodes.PAYLOAD_TOO_LARGE, "Request body too large");
    if (error.type === "charset.unsupported" || error.type === "encoding.unsupported") {
      return new Problem(415, ErrorCodes.UNSUPPORTED_MEDIA_TYPE, "Unsupported request encoding");
    }
    if (error.type === "request.aborted" || error.type === "request.size.invalid") {
      return new Problem(400, ErrorCodes.INVALID_INPUT, "Incomplete request body");
    }
  }

  return new Problem(500, ErrorCodes.INTERNAL_ERROR, "The request could not be completed", { cause: error });
}
