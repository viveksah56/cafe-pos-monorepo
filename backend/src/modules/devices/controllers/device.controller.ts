import { assertQuotaAvailable } from "@/modules/subscriptions/entitlements/services/entitlements.service";
import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { Problem } from "@/error/index";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import { serializableTransaction } from "@/infrastructure/database/transactions";
import { command } from "@/infrastructure/database/idempotent-command";
import { issuedToken, tokenDigest } from "@/shared/security/tokens";
import { newSlug } from "@/shared/resources/slug";
import { parseInput, slugSchema } from "@/shared/validation/input";
import { commandScope, requireOutlet, staffMutation } from "@/modules/access-control/services/auth-policy";
import type { deviceExchangeSchema, deviceInputSchema } from "@/modules/devices/schema/device.schema";
import {
  activeDevice, deviceInclude, enrollmentLifetime, getDeviceSession, invalidDevice, renewDeviceAccess,
} from "@/modules/devices/services/device.service";

class DeviceController {
  async enroll(req: Request, res: Response) {
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    const input = res.locals.validatedBody as ReturnType<typeof deviceInputSchema.parse>;
    const key = res.locals.idempotencyKey as string;

    const data = await staffMutation(req, "device.enroll", async (tx, actor) => {
      requireOutlet(actor, outletSlug);
      return command(tx, commandScope(actor), "device.enroll", key, { outletSlug, input }, async () => {
        if (input.stationSlug && !await tx.stations.findFirst({
          where: { slug: input.stationSlug, outlet_slug: outletSlug, resource_slugs: { archived_at: null } },
          select: { slug: true },
        })) throw new Problem(404, "STATION_NOT_FOUND", "Station not found");

        await assertQuotaAvailable(tx, actor.businessSlug, "max_devices");
        const deviceSlug = newSlug("device");
        const expiresAt = new Date(Date.now() + enrollmentLifetime);
        const code = issuedToken("device-enrollment", deviceSlug);
        await tx.resource_slugs.create({ data: { slug: deviceSlug, kind: "device" } });
        await tx.devices.create({
          data: {
            slug: deviceSlug,
            label: input.name,
            kind: input.kind,
            outlet_slug: outletSlug,
            station_slug: input.stationSlug,
            enrollment_hash: tokenDigest(code),
            enrollment_expires_at: expiresAt,
          },
        });
        await recordAudit(tx, {
          ...staffAuditActor(actor),
          outletSlug,
          deviceSlug,
          action: "device.enrolled",
          requiredPermission: "device.enroll",
          outcome: "success",
          targetKind: "device",
          targetSlug: deviceSlug,
          req,
          metadata: { name: input.name, kind: input.kind, stationSlug: input.stationSlug ?? null },
        });
        return { deviceSlug, expiresAt: expiresAt.toISOString() };
      });
    });

    respond.created(res, { data: { ...data, enrollmentCode: issuedToken("device-enrollment", data.deviceSlug) } });
  }

  async revoke(req: Request, res: Response) {
    const outletSlug = parseInput(slugSchema, req.params.outletSlug, "Invalid outlet slug");
    const deviceSlug = parseInput(slugSchema, req.params.deviceSlug, "Invalid device slug");

    await staffMutation(req, "device.enroll", async (tx, actor) => {
      requireOutlet(actor, outletSlug);
      const device = await tx.devices.findFirst({ where: { slug: deviceSlug, outlet_slug: outletSlug } });
      if (!device) throw new Problem(404, "DEVICE_NOT_FOUND", "Device not found");
      if (!device.revoked_at) {
        await tx.devices.update({
          where: { slug: deviceSlug },
          data: { revoked_at: new Date(), access_hash: null, access_expires_at: null },
        });
        await recordAudit(tx, {
          ...staffAuditActor(actor),
          outletSlug,
          deviceSlug,
          action: "device.revoked",
          requiredPermission: "device.enroll",
          outcome: "success",
          targetKind: "device",
          targetSlug: deviceSlug,
          req,
        });
      }
    });

    res.status(204).end();
  }

  async issueCredential(req: Request, res: Response) {
    const input = res.locals.validatedBody as ReturnType<typeof deviceExchangeSchema.parse>;
    const data = await serializableTransaction(async (tx) => {
      const device = await tx.devices.findUnique({
        where: { enrollment_hash: tokenDigest(input.enrollmentCode) },
        include: deviceInclude,
      });
      if (!device || !activeDevice(device) || device.access_hash || device.enrollment_expires_at <= new Date()) {
        throw invalidDevice();
      }
      const issued = await renewDeviceAccess(tx, device.slug);
      await recordAudit(tx, {
        businessSlug: device.outlets.business_slug,
        outletSlug: device.outlet_slug,
        actorType: "device",
        deviceSlug: device.slug,
        action: "device.credential_issued",
        outcome: "success",
        targetKind: "device",
        targetSlug: device.slug,
        req,
        metadata: { kind: device.kind },
      });
      return issued;
    });
    respond.created(res, { data });
  }

  async session(req: Request, res: Response) {
    respond.success(res, { data: await getDeviceSession(req.get("Authorization")) });
  }

  async rotateCredential(req: Request, res: Response) {
    const data = await serializableTransaction(async (tx) => {
      const device = await getDeviceSession(req.get("Authorization"), tx);
      const rotated = await renewDeviceAccess(tx, device.deviceSlug);
      await recordAudit(tx, {
        businessSlug: device.businessSlug,
        outletSlug: device.outletSlug,
        actorType: "device",
        deviceSlug: device.deviceSlug,
        action: "device.credential_rotated",
        outcome: "success",
        targetKind: "device",
        targetSlug: device.deviceSlug,
        req,
        metadata: { kind: device.kind },
      });
      return rotated;
    });
    respond.created(res, { data });
  }
}

const deviceController = new DeviceController();
export default deviceController;
