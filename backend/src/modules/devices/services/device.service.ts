import { prisma } from "../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { newToken, tokenDigest } from "@/shared/security/tokens";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";

export const enrollmentLifetime = 15 * 60 * 1000;
export const accessLifetime = 8 * 60 * 60 * 1000;

export const deviceInclude = {
  resource_slugs: { select: { archived_at: true } },
  outlets: {
    select: {
      business_slug: true,
      resource_slugs: { select: { archived_at: true } },
      businesses: { select: { resource_slugs: { select: { archived_at: true } } } },
    },
  },
  stations: { include: { resource_slugs: true } },
} as const;

type DeviceScope = {
  outlet_slug: string;
  resource_slugs: { archived_at: Date | null };
  outlets: { resource_slugs: { archived_at: Date | null }; businesses: { resource_slugs: { archived_at: Date | null } } };
  stations: { outlet_slug: string; resource_slugs: { archived_at: Date | null } } | null;
  revoked_at: Date | null;
};

export function activeDevice(device: DeviceScope) {
  return !device.revoked_at && !device.resource_slugs.archived_at && !device.outlets.resource_slugs.archived_at
    && !device.outlets.businesses.resource_slugs.archived_at
    && (!device.stations || (device.stations.outlet_slug === device.outlet_slug && !device.stations.resource_slugs.archived_at));
}

export function invalidDevice() {
  return new Problem(401, "DEVICE_CREDENTIAL_INVALID", "The device credential is invalid or has expired");
}

export async function getDeviceSession(authorization: string | undefined, db: DatabaseTransaction = prisma) {
  const value = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(authorization ?? "")?.[1];
  if (!value) throw invalidDevice();
  const device = await db.devices.findUnique({
    where: { access_hash: tokenDigest(value) },
    include: deviceInclude,
  });
  if (!device?.access_expires_at || device.access_expires_at <= new Date() || !activeDevice(device)) {
    throw invalidDevice();
  }
  return {
    deviceSlug: device.slug,
    businessSlug: device.outlets.business_slug,
    outletSlug: device.outlet_slug,
    stationSlug: device.station_slug,
    kind: device.kind,
    expiresAt: device.access_expires_at.toISOString(),
  };
}

export async function renewDeviceAccess(db: DatabaseTransaction, deviceSlug: string) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + accessLifetime);
  await db.devices.update({
    where: { slug: deviceSlug },
    data: { access_hash: tokenDigest(token), access_expires_at: expiresAt },
  });
  return { deviceSlug, accessToken: token, expiresAt: expiresAt.toISOString() };
}
