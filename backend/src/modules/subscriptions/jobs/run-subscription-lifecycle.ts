import { prisma } from "@/infrastructure/database/client";
import { logger } from "@/infrastructure/logger/logger";
import { runConfiguredSubscriptionLifecycle } from "./subscription-lifecycle.job.js";

try {
  const result = await runConfiguredSubscriptionLifecycle();
  logger.info("subscription.lifecycle.complete", result);
  if (result.failed) process.exitCode = 1;
} catch {
  logger.error("subscription.lifecycle.failed");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
