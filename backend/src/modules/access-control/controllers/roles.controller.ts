import { respond } from "@/shared/http/api-response";
import { extractDeviceInfo } from "@/modules/devices/services/device-info";
import { createRole, updateRole } from "@/modules/access-control/services/roles.service";
import { listRoles } from "@/modules/access-control/repositories/roles.repository";
import type { Request, Response } from "express";
import { Problem } from "@/error/index";
import { command } from "@/infrastructure/database/idempotent-command";
import { pageQuery, pageResult } from "@/shared/http/pagination";
import { parseInput, slugSchema } from "@/shared/validation/input";
import { isPrismaError } from "@/error/prisma.error";
import { commandScope, staffMutation, staffRequest } from "@/modules/access-control/services/auth-policy";
import { assignableRole, permissions, presetOnlyPermissions, rolePermissions } from "@/modules/access-control/services/roles";
import { customRoleSchema, roleUpdateSchema } from "@/modules/access-control/schema/roles.schemas";

class RolesController {
  async listRoles(req: Request, res: Response) {
    const actor = await staffRequest(req, "roles.view");
    const scope = "roles:" + commandScope(actor);
    const { limit, after } = pageQuery(req.query, scope);
    const roles = await listRoles(actor.businessSlug, after, limit);
    const page = pageResult(roles.map((role) => ({
      slug: role.slug,
      name: role.label,
      permissions: rolePermissions(role, actor.businessSlug) ?? [],
      assignable: assignableRole(role, actor.businessSlug, actor.roleSlug),
      editable: role.business_slug === actor.businessSlug && actor.permissions.includes("roles.manage"),
    })), limit, scope);
    respond.success(res, {
      ...page, meta: {
        ...page.meta, capabilities: actor.permissions.includes("roles.manage")
          ? permissions.filter((permission) => !presetOnlyPermissions.has(permission)) : []
      }
    });
  }

  async updateRole(req: Request, res: Response) {
    const slug = parseInput(slugSchema, req.params.roleSlug, "Invalid role slug");
    const input = res.locals.validatedBody as ReturnType<typeof roleUpdateSchema.parse>;
    const key = res.locals.idempotencyKey as string;
    try {
      const data = await staffMutation(req, "roles.manage", (tx, actor) =>
        command(tx, commandScope(actor), "roles.update", key, { slug, input }, () => updateRole(tx, actor, slug, input, extractDeviceInfo(req))),
      );
      respond.success(res, { data });
    } catch (error) {
      if (!isPrismaError(error, "P2002")) throw error;
      throw new Problem(409, "ROLE_ALREADY_EXISTS", "A role with this name already exists");
    }
  }

  async createRole(req: Request, res: Response) {
    const input = res.locals.validatedBody as ReturnType<typeof customRoleSchema.parse>;
    const key = res.locals.idempotencyKey as string;
    try {
      const role = await staffMutation(req, "roles.manage", (tx, actor) =>
        command(tx, commandScope(actor), "roles.create", key, input, () => createRole(tx, actor, input, extractDeviceInfo(req))),
      );
      respond.created(res, { data: role });
    } catch (error) {
      if (!isPrismaError(error, "P2002")) throw error;
      throw new Problem(409, "ROLE_ALREADY_EXISTS", "A role with this name already exists");
    }
  }
}

export default new RolesController();
