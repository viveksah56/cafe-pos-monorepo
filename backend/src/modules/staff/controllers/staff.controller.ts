import { respond } from "@/shared/http/api-response";
import type { invitationAcceptance, invitationInput, membershipInput } from "@/modules/staff/schema/staff.schema";
import type { Request, Response } from "express";
import { prisma } from "../../../infrastructure/database/client.js";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import { command } from "@/infrastructure/database/idempotent-command";
import { issuedToken } from "@/shared/security/tokens";
import { pageQuery, pageResult } from "@/shared/http/pagination";
import { parseInput, slugSchema } from "@/shared/validation/input";
import { commandScope, staffMutation, staffRequest } from "@/modules/access-control/services/auth-policy";
import {
  acceptInvitation, createInvitation, issuePasswordReset,
  listMemberships, revokeInvitation, updateMembership,
} from "@/modules/staff/services/staff.service";

class StaffController {
  async createInvitation(req: Request, res: Response) {
    const input = res.locals.validatedBody as ReturnType<typeof invitationInput.parse>;
    const key = res.locals.idempotencyKey as string;
    const invite = await staffMutation(req, "staff.invite", (tx, actor) =>
      command(tx, commandScope(actor), "staff.invite", key, input, async () => {
        const created = await createInvitation(tx, actor, input);
        await recordAudit(tx, {
          ...staffAuditActor(actor),
          action: "staff.invited",
          requiredPermission: "staff.invite",
          outcome: "success",
          targetKind: "staff_invitation",
          targetSlug: created.slug,
          req,
          metadata: { roleSlug: input.roleSlug, outletSlugs: input.outletSlugs },
        });
        return created;
      }),
    );
    respond.created(res, { data: { ...invite, inviteToken: issuedToken("invite", invite.slug) } });
  }

  async acceptInvitation(req: Request, res: Response) {
    const input = res.locals.validatedBody as ReturnType<typeof invitationAcceptance.parse>;
    respond.created(res, { data: await acceptInvitation(input) });
  }

  async revokeInvitation(req: Request, res: Response) {
    const slug = parseInput(slugSchema, req.params.invitationSlug, "Invalid invitation slug");
    await staffMutation(req, "staff.invite", async (tx, actor) => {
      await revokeInvitation(tx, actor, slug);
      await recordAudit(tx, {
        ...staffAuditActor(actor),
        action: "staff.invitation_revoked",
        requiredPermission: "staff.invite",
        outcome: "success",
        targetKind: "staff_invitation",
        targetSlug: slug,
        req,
      });
    });
    res.status(204).end();
  }

  async listMemberships(req: Request, res: Response) {
    const actor = await staffRequest(req, "staff.view");
    const scope = "memberships:" + commandScope(actor);
    const { limit, after } = pageQuery(req.query, scope);
    respond.success(res, pageResult(await listMemberships(prisma, actor, limit, after), limit, scope));
  }

  async updateMembership(req: Request, res: Response) {
    const slug = parseInput(slugSchema, req.params.membershipSlug, "Invalid membership slug");
    const input = res.locals.validatedBody as ReturnType<typeof membershipInput.parse>;
    const key = res.locals.idempotencyKey as string;
    const membership = await staffMutation(req, "staff.manage", (tx, actor) =>
      command(tx, commandScope(actor), "staff.membership.update", key, { slug, input }, async () => {
        const updated = await updateMembership(tx, actor, slug, input);
        await recordAudit(tx, {
          ...staffAuditActor(actor),
          action: "staff.membership_updated",
          requiredPermission: "staff.manage",
          outcome: "success",
          targetKind: "user",
          targetSlug: slug,
          req,
          metadata: { roleSlug: input.roleSlug, status: input.status },
        });
        return updated;
      }),
    );
    respond.success(res, { data: membership });
  }

  async issuePasswordReset(req: Request, res: Response) {
    const slug = parseInput(slugSchema, req.params.membershipSlug, "Invalid membership slug");
    const key = res.locals.idempotencyKey as string;
    const { reference, expiresAt } = await staffMutation(req, "staff.manage", (tx, actor) =>
      command(tx, commandScope(actor), "staff.password-reset.issue", key, { slug }, () => issuePasswordReset(tx, actor, slug)),
    );
    respond.created(res, { data: { resetToken: issuedToken("password-reset", reference), expiresAt } });
  }
}

const staffController = new StaffController();
export default staffController;
