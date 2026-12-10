import { prisma } from "../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import type { HealthCheckStatus } from "../types/health.types.js";

export function getLivenessStatus(): HealthCheckStatus {
  return { status: "ok", checkedAt: new Date().toISOString() };
}

export async function getReadinessStatus(): Promise<HealthCheckStatus> {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    throw new Problem(503, "DATABASE_UNAVAILABLE", "The PostgreSQL connection is unavailable");
  }
  return { status: "ready", checkedAt: new Date().toISOString() };
}
