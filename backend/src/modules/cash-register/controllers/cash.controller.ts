import { respond } from "@/shared/http/api-response";
import { readDaybook, listDrawerHistory } from "@/modules/cash-register/repositories/cash.repository";
import { moveCash } from "@/modules/cash-register/services/drawer-movements.service";
import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/client";
import { parseInput, slugSchema } from "@/shared/validation/input";
import { businessDate } from "@/shared/date/business-date";
import { drawerData } from "@/modules/cash-register/services/drawer.service";
import { readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";
import {
  cashAdjustmentSchema
} from "@/modules/cash-register/schema/cash.schema";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

class CashController {
  async adjustDrawer(req: Request, res: Response) {
    const drawerSlug = outletParam(req, "drawerSlug");
    const input = parseInput(cashAdjustmentSchema, req.body);
    const data = await outletWrite(req, "drawer.move_cash", "drawer.adjust", { drawerSlug, input }, async (db, actor, outletSlug) => {
      const outlet = await readOutlet(db, outletSlug, actor.businessSlug);
      return moveCash(
        db,
        outletSlug,
        drawerSlug,
        actor.userSlug,
        input.expectedVersion,
        businessDate(outlet.time_zone),
        input.direction === "out" ? -input.amountPaisa : input.amountPaisa,
        input.reason,
      );
    });
    respond.created(res, { data });
  }

  async daybook(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "drawer.view");
    const outlet = await readOutlet(prisma, outletSlug, actor.businessSlug);
    const day = req.query.date === undefined
      ? businessDate(outlet.time_zone).toISOString().slice(0, 10)
      : parseInput(z.iso.date(), req.query.date, "Choose a valid business date.");
    const electronic = actor.permissions.includes("payment.view");
    const rows = await readDaybook(outletSlug, day, electronic);
    respond.success(res, {
      data: {
        businessDate: day, electronic, tenders: rows.map((row) => ({
          method: row.method, payments: Number(row.payments), confirmedPaisa: Number(row.confirmed),
          pendingPaisa: Number(row.pending), refundedPaisa: Number(row.refunds), netPaisa: Number(row.confirmed - row.refunds),
        }))
      }
    });
  }

  async listDrawers(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "drawer.view");
    const registerSlug = parseInput(slugSchema.optional(), req.query.registerSlug, "Invalid register slug");
    const rows = await listDrawerHistory(outletSlug, registerSlug);
    const data = await Promise.all(rows.map(async (row) => ({
      ...(await drawerData(prisma, row)),
      registerName: row.registers.name,
      openedAt: row.opened_at.toISOString(),
      closedAt: row.closed_at?.toISOString() ?? null,
      movements: row.drawer_movements.map((entry) => ({
        slug: entry.slug,
        amountPaisa: entry.amount_paisa,
        reason: entry.reason,
        createdAt: entry.created_at.toISOString(),
        invoiceSlug: entry.invoice_slug,
      })),
    })));
    respond.success(res, { data });
  }

}

const cashController = new CashController();
export default cashController;
