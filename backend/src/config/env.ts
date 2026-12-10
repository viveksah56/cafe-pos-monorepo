import "dotenv/config";
import { environmentSchema } from "./environment.schema.js";
import { logger } from "@/infrastructure/logger/logger";

const result = environmentSchema.safeParse(process.env);
if (!result.success) {
  const fields = [...new Set(result.error.issues.map(issue => issue.path.join(".")))].join(",");
  logger.error("configuration.invalid", { fields });
  throw new Error("Invalid server configuration. Check the logged setting names.");
}

export const env = result.data;
