import { Prisma } from "@/prisma/generated/client";
import { Problem } from "@/error/app.error";

export function isPrismaError(error: unknown, code: string) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

export function getPrismaErrorCode(error: unknown): string | undefined {
  return error instanceof Prisma.PrismaClientKnownRequestError ? error.code : undefined;
}

export function normalizePrismaError(error: unknown): Problem | undefined {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return databaseUnavailable(error);
  }

  switch (getPrismaErrorCode(error)) {
    case "P2002":
      return new Problem(409, "CONFLICT", "A matching record already exists");
    case "P2003":
      return new Problem(409, "RELATION_CONFLICT", "Related records prevent this operation");
    case "P2025":
      return new Problem(404, "NOT_FOUND", "Record not found");
    case "P2034":
      return new Problem(409, "WRITE_CONFLICT", "Concurrent update; retry the request");
    case "P1001":
    case "P1002":
    case "P1017":
    case "P2024":
      return databaseUnavailable(error);
    default:
      return undefined;
  }
}

function databaseUnavailable(cause: unknown) {
  return new Problem(503, "DATABASE_UNAVAILABLE", "Database temporarily unavailable", { cause });
}
