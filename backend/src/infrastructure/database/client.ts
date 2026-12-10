import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/config/env";
import { PrismaClient } from "@/prisma/generated/client";
import { buildPoolConfig } from "@/infrastructure/database/pool.config";

export const databasePoolConfig = buildPoolConfig({
  connectionString: env.DATABASE_URL,
  max: env.DATABASE_POOL_MAX,
});

const adapter = new PrismaPg(databasePoolConfig);

export const prisma = new PrismaClient({ adapter });
