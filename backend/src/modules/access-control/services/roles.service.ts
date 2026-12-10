import type { z } from "zod";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { Problem } from "@/error/app.error";
import { newSlug } from "@/shared/resources/slug";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { RequestDeviceInfo } from "@/modules/devices/services/device-info";
import type { customRoleSchema, roleUpdateSchema } from "@/modules/access-control/schema/roles.schemas";

export async function updateRole(
  tx: DatabaseTransaction, actor: StaffSession, slug: string,
  input: z.infer<typeof roleUpdateSchema>, device: RequestDeviceInfo,
) {
  const scope = { slug, business_slug: actor.businessSlug, resource_slugs: { archived_at: null } };
  const changed = await tx.roles.updateMany({
    where: { ...scope, label: input.expectedName, permissions: { equals: input.expectedPermissions } },
    data: { label: input.name, permissions: input.permissions },
  });
  if (!changed.count) {
    const exists = await tx.roles.findFirst({ where: scope, select: { slug: true } });
    if (!exists) throw new Problem(404, "ROLE_NOT_FOUND", "Editable role not found.");
    throw new Problem(409, "ROLE_CHANGED", "This role changed. Refresh and reopen the editor.");
  }
  await recordAudit(tx, {
    ...staffAuditActor(actor), action: "role.updated", requiredPermission: "roles.manage",
    outcome: "success", targetKind: "role", targetSlug: slug, device,
    metadata: { name: input.name, permissionCount: input.permissions.length },
  });
  return { slug, name: input.name, permissions: input.permissions };
}

export async function createRole(
  tx: DatabaseTransaction, actor: StaffSession,
  input: z.infer<typeof customRoleSchema>, device: RequestDeviceInfo,
) {
  const slug = newSlug("role");
  await tx.resource_slugs.create({ data: { slug, kind: "role" } });
  await tx.roles.create({
    data: { slug, label: input.name, permissions: input.permissions, business_slug: actor.businessSlug },
  });
  await recordAudit(tx, {
    ...staffAuditActor(actor),
    action: "role.created",
    requiredPermission: "roles.manage",
    outcome: "success",
    targetKind: "role",
    targetSlug: slug,
    device,
    metadata: { name: input.name, permissionCount: input.permissions.length },
  });
  return { slug, name: input.name, permissions: input.permissions };
}
