import { respond } from "@/shared/http/api-response";
import { listFloorTables, listReservations } from "@/modules/tables/repositories/floor.repository";
import { bookReservation, cancelReservation } from "@/modules/tables/services/reservations.service";
import { createTable, seatTable, releaseTable, moveTable, sendTableOrder, voidTableOrder } from "@/modules/tables/services/floor.service";
import type { Request, Response } from "express";
import { parseInput } from "@/shared/validation/input";
import {
  closeTableSchema, moveTableSchema, reservationInputSchema, seatInputSchema,
  tableInputSchema, tableOrderInputSchema, voidOrderInputSchema,
} from "@/modules/tables/schema/floor.schema";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

class FloorController {
  async listTables(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "floor.view");
    const canReadBills = actor.permissions.includes("bill.view");
    const rows = await listFloorTables(outletSlug, canReadBills);
    respond.success(res, {
      data: rows.map((table) => ({
        slug: table.slug,
        name: table.name,
        seats: table.seats,
        partySize: table.party_size,
        version: table.version,
        rounds: table.orders.map((order) => {
          const billingStarted = order.bills.length > 0;
          const billPaid = billingStarted && order.bills.every((bill) =>
            Boolean(bill.invoices) ||
            bill.billing_tenders.filter((t) => t.status === "confirmed").reduce((sum, t) => sum + t.amount_paisa, 0) >= bill.total_paisa,
          );
          const billPending = !billPaid && order.bills.some((bill) => bill.billing_tenders.some((t) => t.status === "pending"));
          return {
            slug: order.slug,
            number: order.number,
            status: order.status,
            totalPaisa: order.total_paisa,
            billingStarted,
            billPaid,
            billPending,
            items: order.order_lines.map(({ name, quantity, variant, extra_names }) => ({ name, quantity, variant, modifierNames: extra_names })),
          };
        }),
      })),
    });
  }

  async createTable(req: Request, res: Response) {
    const input = parseInput(tableInputSchema, req.body);
    const data = await outletWrite(req, "floor.manage", "table.create", input, (db, _actor, outletSlug) =>
      createTable(db, outletSlug, input),
    );
    respond.created(res, { data });
  }

  async seatTable(req: Request, res: Response) {
    const tableSlug = outletParam(req, "tableSlug");
    const input = parseInput(seatInputSchema, req.body);
    const data = await outletWrite(req, "floor.seat", "table.seat", { tableSlug, input }, (db, actor, outletSlug) =>
      seatTable(db, actor, outletSlug, tableSlug, input),
    );
    respond.success(res, { data });
  }

  async releaseTable(req: Request, res: Response) {
    const tableSlug = outletParam(req, "tableSlug");
    const input = parseInput(closeTableSchema, req.body);
    const data = await outletWrite(req, "floor.close", "table.release", { tableSlug, input }, (db, _actor, outletSlug) =>
      releaseTable(db, outletSlug, tableSlug, input),
    );
    respond.success(res, { data });
  }

  async moveTable(req: Request, res: Response) {
    const tableSlug = outletParam(req, "tableSlug");
    const input = parseInput(moveTableSchema, req.body);
    const data = await outletWrite(req, "floor.move", "table.move", { tableSlug, input }, (db, _actor, outletSlug) =>
      moveTable(db, outletSlug, tableSlug, input),
    );
    respond.success(res, { data });
  }

  async listReservations(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "reservations.read");
    const rows = await listReservations(outletSlug);
    respond.success(res, {
      data: rows.map((row) => ({
        slug: row.slug,
        tableSlug: row.table_slug,
        guestName: row.guest_name,
        partySize: row.party_size,
        startsAt: row.starts_at.toISOString(),
        endsAt: row.ends_at.toISOString(),
      })),
    });
  }

  async createReservation(req: Request, res: Response) {
    const input = parseInput(reservationInputSchema, req.body);
    const data = await outletWrite(req, "reservations.manage", "reservation.book", input, (db, _actor, outletSlug) =>
      bookReservation(db, outletSlug, input),
    );
    respond.created(res, { data });
  }

  async cancelReservation(req: Request, res: Response) {
    const slug = outletParam(req, "reservationSlug");
    const data = await outletWrite(req, "reservations.manage", "reservation.cancel", { slug }, (db, _actor, outletSlug) =>
      cancelReservation(db, outletSlug, slug),
    );
    respond.success(res, { data });
  }

  async sendTableOrder(req: Request, res: Response) {
    const tableSlug = outletParam(req, "tableSlug");
    const input = parseInput(tableOrderInputSchema, req.body);
    const data = await outletWrite(req, ["order.create", "order.send"], "table.send_round", { tableSlug, input }, (db, actor, outletSlug) =>
      sendTableOrder(db, actor, outletSlug, tableSlug, input),
    );
    respond.created(res, { data });
  }

  async voidTableOrder(req: Request, res: Response) {
    const orderSlug = outletParam(req, "orderSlug");
    const input = parseInput(voidOrderInputSchema, req.body);
    const data = await outletWrite(req, "order.void", "table.void_round", { orderSlug, input }, (db, actor, outletSlug) =>
      voidTableOrder(db, actor, outletSlug, orderSlug, input),
    );
    respond.success(res, { data });
  }
}

const floorController = new FloorController();
export default floorController;
