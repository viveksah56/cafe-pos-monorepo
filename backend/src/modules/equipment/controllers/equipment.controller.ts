import { respond } from "@/shared/http/api-response";
import { createRegister, renameRegister, createStation, renameStation } from "@/modules/equipment/services/equipment.service";
import type { Request, Response } from "express";
import { prisma } from "../../../infrastructure/database/client.js";
import { parseInput } from "@/shared/validation/input";
import { registerInputSchema, stationInputSchema } from "@/modules/equipment/schema/equipment.schema";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

class EquipmentController {
  async listRegisters(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "register.manage");
    const data = await prisma.registers.findMany({
      where: { outlet_slug: outletSlug, resource_slugs: { archived_at: null } },
      select: { slug: true, name: true },
      orderBy: [{ name: "asc" }, { slug: "asc" }],
    });
    respond.success(res, { data });
  }

  async createRegister(req: Request, res: Response) {
    const input = parseInput(registerInputSchema, req.body);
    const data = await outletWrite(req, "register.manage", "register.create", input, (db, _actor, outletSlug) =>
      createRegister(db, outletSlug, input),
    );
    respond.created(res, { data });
  }

  async renameRegister(req: Request, res: Response) {
    const slug = outletParam(req, "registerSlug");
    const input = parseInput(registerInputSchema, req.body);
    const data = await outletWrite(req, "register.manage", "register.rename", { slug, input }, (db, _actor, outletSlug) =>
      renameRegister(db, outletSlug, slug, input),
    );
    respond.success(res, { data });
  }

  async createStation(req: Request, res: Response) {
    const input = parseInput(stationInputSchema, req.body);
    const data = await outletWrite(req, "station.manage", "station.create", input, (db, _actor, outletSlug) =>
      createStation(db, outletSlug, input),
    );
    respond.created(res, { data });
  }

  async renameStation(req: Request, res: Response) {
    const slug = outletParam(req, "stationSlug");
    const input = parseInput(registerInputSchema, req.body);
    const data = await outletWrite(req, "station.manage", "station.rename", { slug, input }, (db, _actor, outletSlug) =>
      renameStation(db, outletSlug, slug, input),
    );
    respond.success(res, { data });
  }

  async listDevices(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "device.enroll");
    const devices = await prisma.devices.findMany({
      where: { outlet_slug: outletSlug, resource_slugs: { archived_at: null } },
      orderBy: [{ label: "asc" }, { slug: "asc" }],
      select: {
        slug: true,
        label: true,
        kind: true,
        station_slug: true,
        stations: { select: { name: true } },
        revoked_at: true,
        access_expires_at: true,
        enrollment_expires_at: true,
      },
    });
    const now = new Date();
    respond.success(res, {
      data: devices.map((row) => ({
        slug: row.slug,
        label: row.label,
        kind: row.kind,
        station: row.stations?.name ?? null,
        status: row.revoked_at
          ? "revoked"
          : row.access_expires_at && row.access_expires_at > now
            ? "credential active"
            : row.enrollment_expires_at && row.enrollment_expires_at > now
              ? "awaiting enrollment"
              : "expired",
      })),
    });
  }
}

const equipmentController = new EquipmentController();
export default equipmentController;
