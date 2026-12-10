import { prisma } from "@/infrastructure/database/client";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { FEATURE_REGISTRY } from "../services/features.constants.js";

export async function syncFeatureDefinitions(db: DatabaseTransaction | typeof prisma = prisma) {
  for (const item of FEATURE_REGISTRY) {
    await db.subscription_feature_definitions.upsert({
      where: { key: item.key },
      create: {
        key: item.key,
        category: item.category,
        display_name: item.displayName,
        description: item.description,
        availability_status: item.availabilityStatus,
        is_mandatory: item.isMandatory,
        display_order: item.displayOrder,
      },
      update: {
        category: item.category,
        display_name: item.displayName,
        description: item.description,
        availability_status: item.availabilityStatus,
        is_mandatory: item.isMandatory,
        display_order: item.displayOrder,
      },
    });
  }
}

export function readFeatureDefinitions() {
  return prisma.subscription_feature_definitions.findMany({
    orderBy: [{ display_order: "asc" }, { key: "asc" }],
  });
}
