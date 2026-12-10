import { createServer } from "node:http";
import { createApp } from "@/app";
import { env } from "@/config/env";
import { prisma } from "@/infrastructure/database/client";
import { logger } from "@/infrastructure/logger/logger";

const server = createServer({
  headersTimeout: env.HTTP_HEADERS_TIMEOUT_MS,
  requestTimeout: env.HTTP_REQUEST_TIMEOUT_MS,
  connectionsCheckingInterval: 1000,
}, createApp()).listen(env.PORT, env.HOST, () => {
  logger.info("http.listening", { host: env.HOST, port: env.PORT });
});

server.once("error", (error: NodeJS.ErrnoException) => {
  logger.error("http.start_failed", { code: error.code ?? "UNKNOWN" });
  process.exitCode = 1;
  void prisma.$disconnect().catch(() => logger.error("database.disconnect_failed"));
});

function shutdown() {
  const timeout = setTimeout(() => {
    logger.error("http.shutdown_timeout");
    process.exitCode = 1;
    server.closeAllConnections();
  }, 10_000).unref();

  server.close(() => {
    void prisma.$disconnect()
      .catch(() => {
        logger.error("database.disconnect_failed");
        process.exitCode = 1;
      })
      .finally(() => clearTimeout(timeout));
  });
}

process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
