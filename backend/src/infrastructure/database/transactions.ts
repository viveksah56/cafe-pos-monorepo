import { Problem } from "@/error/app.error";
import { isPrismaError } from "@/error/prisma.error";
import { prisma } from "@/infrastructure/database/client";
import type { Prisma } from "@/prisma/generated/client";

export type DatabaseTransaction = Prisma.TransactionClient;

export class RetryCommand extends Error { }

function isWriteConflict(error: unknown) {
  if (isPrismaError(error, "P2034")) return true;
  // A PostgreSQL serialization failure at commit can escape the driver adapter
  // before Prisma wraps it as a known request error.
  return error instanceof Error && error.name === "DriverAdapterError" &&
    typeof error.cause === "object" && error.cause !== null &&
    "kind" in error.cause && error.cause.kind === "TransactionWriteConflict";
}

export async function serializableTransaction<T>(work: (tx: DatabaseTransaction) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.$transaction(work, { isolationLevel: "Serializable" });
    } catch (error) {
      if (!(error instanceof RetryCommand) && !isWriteConflict(error)) throw error;
      if (attempt >= 3) throw new Problem(409, "AUTH_CONFLICT", "The account changed concurrently. Retry this request.");
    }
  }
}
