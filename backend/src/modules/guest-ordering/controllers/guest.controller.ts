import { respond } from "@/shared/http/api-response";
import { loadGuestMenu, trackGuestOrder, submitGuestOrder } from "@/modules/guest-ordering/services/guest-public.service";
import { readPendingGuestOrders } from "@/modules/guest-ordering/repositories/guest.repository";
import { issueMenuVisit, resolveGuestOrder } from "@/modules/guest-ordering/services/guest.service";
import type { Request, Response } from "express";
import { Problem } from "@/error/index";
import { idempotencySchema, parseInput } from "@/shared/validation/input";
import { issuedToken, tokenDigest, tokenSchema } from "@/shared/security/tokens";
import {
  guestDecisionInputSchema, guestLinkInputSchema, guestOrderInputSchema,
} from "@/modules/guest-ordering/schema/guest.schema";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

function hashHeader(req: Request) {
  const token = req.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token || !tokenSchema.safeParse(token).success) throw new Problem(404, "GUEST_LINK_UNAVAILABLE", "This guest link is unavailable.");
  return tokenDigest(token);
}

class GuestController {
  async menu(req: Request, res: Response) {
    respond.success(res, { data: await loadGuestMenu(hashHeader(req)) });
  }

  async submitOrder(req: Request, res: Response) {
    const input = parseInput(guestOrderInputSchema, req.body);
    const key = parseInput(idempotencySchema, req.get("Idempotency-Key"), "A valid Idempotency-Key is required");
    const hash = hashHeader(req);
    respond.created(res, { data: await submitGuestOrder(hash, key, input) });
  }

  async tracking(req: Request, res: Response) {
    respond.success(res, { data: await trackGuestOrder(hashHeader(req)) });
  }

  async issueMenuLink(req: Request, res: Response) {
    const tableSlug = outletParam(req, "tableSlug");
    const input = parseInput(guestLinkInputSchema, req.body);
    const data = await outletWrite(req, "floor.qr.manage", "guest.issue_visit", { tableSlug, input }, (db, _actor, outletSlug) =>
      issueMenuVisit(db, outletSlug, tableSlug, input),
    );
    respond.created(res, { data: { token: issuedToken("guest-visit", data.reference) } });
  }

  async listGuestOrders(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "order.accept");
    const rows = await readPendingGuestOrders(outletSlug);
    respond.success(res, {
      data: rows.map((row) => ({
        slug: row.slug,
        tableName: row.table_name,
        totalPaisa: row.total_paisa,
        createdAt: row.created_at.toISOString(),
        items: row.items,
      })),
    });
  }

  async resolveGuestOrder(req: Request, res: Response) {
    const slug = outletParam(req, "guestOrderSlug");
    const input = parseInput(guestDecisionInputSchema, req.body);
    const data = await outletWrite(req, "order.accept", "guest.resolve", { slug, input }, (db, actor, outletSlug) =>
      resolveGuestOrder(db, actor, outletSlug, slug, input),
    );
    respond.success(res, { data });
  }
}

const guestController = new GuestController();
export default guestController;
