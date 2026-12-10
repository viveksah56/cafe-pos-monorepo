import type { z } from "zod";
import { Problem } from "@/error/app.error";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { RequestDeviceInfo } from "@/modules/devices/services/device-info";
import type { businessUpdateSchema } from "@/modules/tenants/schema/business.schemas";
import { businessSelect, findBusinessProfile, type BusinessRow } from "@/modules/tenants/repositories/business.repository";

function businessData(row: BusinessRow) {
  return {
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    logoUrl: row.logo_url,
    accentColor: row.accent_color,
    supportEmail: row.support_email,
    supportPhone: row.support_phone,
    websiteUrl: row.website_url,
  };
}

export async function getBusinessProfile(businessSlug: string) {
  const business = await findBusinessProfile(businessSlug);
  if (!business) throw new Problem(404, "BUSINESS_NOT_FOUND", "Business not found");
  return businessData(business);
}

export async function updateBusinessProfile(
  tx: DatabaseTransaction,
  actor: StaffSession,
  input: z.infer<typeof businessUpdateSchema>,
  device: RequestDeviceInfo,
) {
  const updated = await tx.businesses.update({
    where: { slug: actor.businessSlug },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.tagline !== undefined ? { tagline: input.tagline } : {}),
      ...(input.logoUrl !== undefined ? { logo_url: input.logoUrl } : {}),
      ...(input.accentColor !== undefined ? { accent_color: input.accentColor } : {}),
      ...(input.supportEmail !== undefined ? { support_email: input.supportEmail } : {}),
      ...(input.supportPhone !== undefined ? { support_phone: input.supportPhone } : {}),
      ...(input.websiteUrl !== undefined ? { website_url: input.websiteUrl } : {}),
    },
    select: businessSelect,
  });
  await recordAudit(tx, {
    ...staffAuditActor(actor),
    action: "business.updated",
    requiredPermission: "outlet.settings.manage",
    outcome: "success",
    targetKind: "business",
    targetSlug: actor.businessSlug,
    device,
    metadata: { fields: Object.keys(input) },
  });
  return businessData(updated);
}
