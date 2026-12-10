import type { z } from "zod";
import type { customRoleSchema, roleUpdateSchema } from "../schema/roles.schemas.js";

export type CreateRoleInput = z.infer<typeof customRoleSchema>;
export type UpdateRoleInput = z.infer<typeof roleUpdateSchema>;
export type { Permission } from "../services/roles.js";
