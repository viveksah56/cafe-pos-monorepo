import type { Prisma } from "@/prisma/generated/client";
import { Problem } from "@/error/app.error";
import { tokenDigest } from "@/shared/security/tokens";
import { RetryCommand, type DatabaseTransaction } from "@/infrastructure/database/transactions";

export async function readCommandResult<T>(
  db: DatabaseTransaction,
  scope: string,
  operation: string,
  key: string,
  input: unknown,
): Promise<T | undefined> {
  const where = { scope, operation, command_key: key };
  const existing = await db.command_results.findUnique({ where: { scope_operation_command_key: where } });
  if (!existing) return undefined;
  if (existing.request_hash !== tokenDigest(JSON.stringify(input))) {
    throw new Problem(409, "IDEMPOTENCY_CONFLICT", "The key was used with a different request");
  }
  return existing.response as T;
}

export async function command<T extends Prisma.InputJsonObject>(
  tx: DatabaseTransaction,
  scope: string,
  operation: string,
  key: string,
  input: unknown,
  execute: () => Promise<T>,
): Promise<T> {
  const where = { scope, operation, command_key: key };
  const requestHash = tokenDigest(JSON.stringify(input));
  const existing = await readCommandResult<T>(tx, scope, operation, key, input);
  if (existing !== undefined) return existing;

  const saved = await tx.command_results.createMany({
    data: { ...where, request_hash: requestHash, response: {} },
    skipDuplicates: true,
  });
  if (!saved.count) throw new RetryCommand();
  const response = await execute();
  await tx.command_results.update({ where: { scope_operation_command_key: where }, data: { response } });
  return response;
}
