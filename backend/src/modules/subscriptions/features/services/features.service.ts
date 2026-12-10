import { FEATURE_CATEGORIES, LIMIT_REGISTRY } from "./features.constants.js";
import { readFeatureDefinitions, syncFeatureDefinitions } from "../repositories/features.repository.js";

export async function listSubscriptionFeatures() {
  let rows = await readFeatureDefinitions();
  if (rows.length === 0) {
    await syncFeatureDefinitions();
    rows = await readFeatureDefinitions();
  }
  return {
    categories: FEATURE_CATEGORIES,
    features: rows.map((row) => ({
      key: row.key,
      category: row.category,
      displayName: row.display_name,
      description: row.description,
      availabilityStatus: row.availability_status,
      isMandatory: row.is_mandatory,
      displayOrder: row.display_order,
    })),
    limits: LIMIT_REGISTRY,
  };
}
