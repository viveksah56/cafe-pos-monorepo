import { z } from "zod";
import { displayNameSchema } from "@/shared/validation/input";
import { permissions, presetOnlyPermissions } from "@/modules/access-control/services/roles";

export const customRoleSchema = z.strictObject({
  name: displayNameSchema,
  permissions: z.array(z.enum(permissions)).max(500).refine(
    (items) => new Set(items).size === items.length && !items.some((item) => presetOnlyPermissions.has(item)),
  ),
});

export const roleUpdateSchema = customRoleSchema.extend({
  expectedName: customRoleSchema.shape.name,
  expectedPermissions: customRoleSchema.shape.permissions,
});
