import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { rolePresets } from "@/modules/access-control/services/roles";

export async function ensureRolePresets(db: DatabaseTransaction) {
  const roles = Object.entries(rolePresets).map(([slug, label]) => ({ slug, label }));
  await db.resource_slugs.createMany({
    data: roles.map(({ slug }) => ({ slug, kind: "role" })),
    skipDuplicates: true,
  });
  await db.roles.createMany({ data: roles, skipDuplicates: true });
}
