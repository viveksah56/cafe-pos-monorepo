import { Problem } from "@/error/app.error";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { RequestDeviceInfo } from "@/modules/devices/services/device-info";
import { readPlatformOverview } from "@/modules/platform/repositories/platform.repository";

export async function getPlatformOverview() {
  const { businesses, outlets, users, activeUsers, openDrawers, activeOrders, invoices, auditCount, deniedAuditCount } =
    await readPlatformOverview();
  const activeTenants = businesses.filter((b) => !b.resource_slugs.archived_at).length;

  return {
    metrics: {
      totalTenants: businesses.length,
      activeTenants,
      suspendedTenants: businesses.length - activeTenants,
      totalOutlets: outlets,
      totalUsers: users,
      activeUsers,
      openDrawers,
      activeOrders,
      totalReceipts: invoices._count._all,
      grossVolumePaisa: invoices._sum.total_paisa ?? 0,
      auditEvents: auditCount,
      deniedEvents: deniedAuditCount,
    },
    tenants: businesses.map((b) => ({
      slug: b.slug,
      name: b.name,
      tagline: b.tagline,
      supportEmail: b.support_email,
      status: b.resource_slugs.archived_at ? "suspended" : "active",
      createdAt: b.resource_slugs.allocated_at.toISOString(),
      outlets: b._count.outlets,
      users: b._count.users,
    })),
  };
}

export async function setTenantStatus(
  tx: DatabaseTransaction, actor: StaffSession, businessSlug: string, status: "active" | "suspended", device: RequestDeviceInfo,
) {
  const business = await tx.businesses.findUnique({ where: { slug: businessSlug }, select: { slug: true, name: true } });
  if (!business) throw new Problem(404, "BUSINESS_NOT_FOUND", "Tenant business not found");
  if (business.slug === actor.businessSlug && status === "suspended") {
    throw new Problem(409, "CANNOT_SUSPEND_SELF", "Cannot suspend the platform operator business");
  }
  await tx.resource_slugs.update({
    where: { slug: businessSlug },
    data: { archived_at: status === "suspended" ? new Date() : null },
  });
  await recordAudit(tx, {
    ...staffAuditActor(actor),
    action: `platform.tenant_${status}`,
    requiredPermission: "platform.manage",
    outcome: "success",
    targetKind: "business",
    targetSlug: businessSlug,
    device,
    metadata: { businessName: business.name },
  });
  return { slug: businessSlug, status };
}
