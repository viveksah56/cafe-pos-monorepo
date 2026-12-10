import { assertQuotaAvailable } from "@/modules/subscriptions/entitlements/services/entitlements.service";
import type { invitationAcceptance, invitationInput, membershipInput } from "@/modules/staff/schema/staff.schema";
import { z } from "zod";
import { prisma } from "../../../infrastructure/database/client.js";
import type { Prisma } from "@/prisma/generated/client";
import { Problem } from "@/error/index";
import { serializableTransaction, type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { issuedToken, tokenDigest } from "@/shared/security/tokens";
import { newSlug } from "@/shared/resources/slug";
import { isPrismaError } from "@/error/prisma.error";
import { hashPassword } from "@/modules/auth/services/password";
import { assignableRole } from "@/modules/access-control/services/roles";
import { loadStaffIdentity, revokeUserSessions, staffUserInclude, updatePassword, type StaffSession } from "@/modules/auth/services/session.service";

const day = 24 * 60 * 60 * 1000;
const membershipSelect = {
  slug: true, name: true, role_slug: true, active: true, removed_at: true,
  outlet_memberships: { select: { outlet_slug: true }, orderBy: { outlet_slug: "asc" } },
  station_memberships: { select: { station_slug: true }, orderBy: { station_slug: "asc" } },
} satisfies Prisma.usersSelect;

type Membership = Prisma.usersGetPayload<{ select: typeof membershipSelect }>;
type Grants = { outletSlugs: string[]; stationSlugs?: string[] };
type Delegator = Pick<StaffSession, "userSlug" | "businessSlug" | "roleSlug" | "outletSlugs" | "permissions">;

export function membershipData(user: Membership) {
  return {
    slug: user.slug,
    displayName: user.name,
    roleSlug: user.role_slug,
    status: user.removed_at ? "removed" as const : user.active ? "active" as const : "suspended" as const,
    outletSlugs: user.outlet_memberships.map(({ outlet_slug }) => outlet_slug),
    stationSlugs: user.station_memberships.map(({ station_slug }) => station_slug),
  };
}

export function membershipScope(actor: Delegator): Prisma.usersWhereInput {
  return {
    business_slug: actor.businessSlug,
    role_slug: { notIn: ["role-customer", "role-device"] },
    resource_slugs: { archived_at: null },
    ...(actor.roleSlug === "role-owner" ? {} : {
      role_slug: { notIn: ["role-owner", "role-customer", "role-device"] },
      outlet_memberships: {
        some: { outlet_slug: { in: actor.outletSlugs } },
        every: { outlet_slug: { in: actor.outletSlugs } },
      },
    }),
  };
}

export async function listMemberships(db: DatabaseTransaction, actor: StaffSession, limit: number, after?: string) {
  const rows = await db.users.findMany({
    where: { ...membershipScope(actor), slug: { gt: after } },
    orderBy: { slug: "asc" }, take: limit + 1, select: membershipSelect,
  });
  return rows.map(membershipData);
}

async function getAssignableRole(db: DatabaseTransaction, actor: Delegator, roleSlug: string) {
  const role = await db.roles.findUnique({ where: { slug: roleSlug }, include: { resource_slugs: true } });
  if (!role || !assignableRole(role, actor.businessSlug, actor.roleSlug)) {
    throw new Problem(403, "ROLE_ASSIGNMENT_DENIED", "This role cannot be assigned");
  }
  return role;
}

async function verifyGrants(db: DatabaseTransaction, actor: Delegator, { outletSlugs, stationSlugs = [] }: Grants) {
  if (!outletSlugs.every((slug) => actor.outletSlugs.includes(slug))) {
    throw new Problem(403, "OUTLET_ASSIGNMENT_DENIED", "An outlet is outside your scope");
  }
  const outletCount = await db.outlets.count({
    where: { slug: { in: outletSlugs }, business_slug: actor.businessSlug, resource_slugs: { archived_at: null } },
  });
  if (outletCount !== outletSlugs.length) throw new Problem(403, "OUTLET_ASSIGNMENT_DENIED", "An outlet is outside your scope");
  if (!stationSlugs.length) return;

  const stationCount = await db.stations.count({
    where: { slug: { in: stationSlugs }, outlet_slug: { in: outletSlugs }, resource_slugs: { archived_at: null } },
  });
  if (stationCount !== stationSlugs.length) {
    throw new Problem(403, "STATION_ASSIGNMENT_DENIED", "An assigned station is outside the selected outlets");
  }
}

export async function createInvitation(db: DatabaseTransaction, actor: StaffSession, input: z.infer<typeof invitationInput>) {
  await getAssignableRole(db, actor, input.roleSlug);
  await verifyGrants(db, actor, input);
  const now = new Date();
  const expiresAt = new Date(input.expiresAt);
  if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= now || expiresAt.getTime() > now.getTime() + 7 * day) {
    throw new Problem(400, "INVALID_EXPIRATION", "Choose an invitation expiration within the next seven days");
  }
  if (await db.users.findUnique({ where: { email: input.identifier }, select: { slug: true } })) {
    throw new Problem(409, "ACCOUNT_EXISTS", "A staff invitation cannot be issued for this address");
  }

  await assertQuotaAvailable(db, actor.businessSlug, "max_staff");
  const slug = newSlug("invite");
  const token = issuedToken("invite", slug);
  await db.staff_invitations.updateMany({
    where: { business_slug: actor.businessSlug, email: input.identifier, accepted_at: null, revoked_at: null },
    data: { revoked_at: now },
  });
  await db.resource_slugs.create({ data: { slug, kind: "invitation" } });
  await db.staff_invitations.create({
    data: {
      slug, email: input.identifier, role_slug: input.roleSlug, outlet_slugs: input.outletSlugs,
      station_slugs: input.stationSlugs ?? [], business_slug: actor.businessSlug, issued_by_slug: actor.userSlug,
      token_hash: tokenDigest(token), expires_at: expiresAt,
    },
  });
  return {
    slug, identifier: input.identifier, roleSlug: input.roleSlug, outletSlugs: input.outletSlugs,
    stationSlugs: input.stationSlugs ?? [], status: "pending" as const, expiresAt: expiresAt.toISOString(),
  };
}

function invalidInvitation() {
  return new Problem(400, "INVITATION_INVALID", "The invitation is invalid or has expired");
}

export async function acceptInvitation(input: z.infer<typeof invitationAcceptance>) {
  const hash = tokenDigest(input.inviteToken);
  const match = await prisma.staff_invitations.findUnique({ where: { token_hash: hash } });
  if (!match || match.accepted_at || match.revoked_at || match.expires_at <= new Date()) throw invalidInvitation();
  const passwordHash = await hashPassword(input.password);

  try {
    return await serializableTransaction(async (tx) => {
      const invite = await tx.staff_invitations.findUnique({ where: { token_hash: hash } });
      if (!invite || invite.accepted_at || invite.revoked_at || invite.expires_at <= new Date()) throw invalidInvitation();
      const issuer = await loadStaffIdentity(tx, invite.issued_by_slug);
      if (issuer?.businessSlug !== invite.business_slug || !issuer.permissions.includes("staff.invite")) {
        throw invalidInvitation();
      }
      const grants = { outletSlugs: invite.outlet_slugs, stationSlugs: invite.station_slugs };
      try {
        await getAssignableRole(tx, issuer, invite.role_slug);
        await verifyGrants(tx, issuer, grants);
      } catch (error) {
        if (error instanceof Problem && error.status === 403) throw invalidInvitation();
        throw error;
      }

      await assertQuotaAvailable(tx, invite.business_slug, "max_staff");
      const slug = newSlug("user");
      await tx.resource_slugs.create({ data: { slug, kind: "user" } });
      await tx.users.create({
        data: {
          slug, email: invite.email, name: input.displayName, password_hash: passwordHash,
          business_slug: invite.business_slug, role_slug: invite.role_slug,
        },
      });
      await replaceGrants(tx, slug, grants);
      await tx.staff_invitations.update({ where: { slug: invite.slug }, data: { accepted_at: new Date() } });
      return membershipData(await tx.users.findUniqueOrThrow({ where: { slug }, select: membershipSelect }));
    });
  } catch (error) {
    if (isPrismaError(error, "P2002")) throw invalidInvitation();
    throw error;
  }
}

export async function revokeInvitation(db: DatabaseTransaction, actor: StaffSession, slug: string) {
  const invite = await db.staff_invitations.findFirst({ where: { slug, business_slug: actor.businessSlug } });
  if (!invite || (actor.roleSlug !== "role-owner" && !invite.outlet_slugs.every((outlet) => actor.outletSlugs.includes(outlet)))) {
    throw new Problem(404, "INVITATION_NOT_FOUND", "Invitation not found");
  }
  if (invite.accepted_at) throw new Problem(409, "INVITATION_ACCEPTED", "The invitation was already accepted");
  if (!invite.revoked_at) {
    await db.staff_invitations.update({ where: { slug }, data: { revoked_at: new Date() } });
  }
}

async function replaceGrants(db: DatabaseTransaction, slug: string, { outletSlugs, stationSlugs = [] }: Grants) {
  await db.station_memberships.deleteMany({ where: { user_slug: slug } });
  await db.outlet_memberships.deleteMany({ where: { user_slug: slug } });
  if (outletSlugs.length) {
    await db.outlet_memberships.createMany({
      data: outletSlugs.map((outlet_slug) => ({ user_slug: slug, outlet_slug })),
    });
  }
  if (stationSlugs.length) {
    await db.station_memberships.createMany({
      data: stationSlugs.map((station_slug) => ({ user_slug: slug, station_slug })),
    });
  }
}

async function managedAccount(db: DatabaseTransaction, actor: StaffSession, slug: string) {
  const account = await db.users.findFirst({ where: { ...membershipScope(actor), slug }, include: staffUserInclude });
  if (!account) throw new Problem(404, "MEMBERSHIP_NOT_FOUND", "Staff membership not found");
  if (slug === actor.userSlug || !assignableRole(account.roles, actor.businessSlug, actor.roleSlug)) {
    throw new Problem(403, "MEMBERSHIP_CHANGE_DENIED", "This staff membership cannot be managed");
  }
  if (account.removed_at) throw new Problem(409, "MEMBERSHIP_REMOVED", "This staff membership has been removed");
  return account;
}

export async function updateMembership(db: DatabaseTransaction, actor: StaffSession, slug: string, input: z.infer<typeof membershipInput>) {
  const account = await managedAccount(db, actor, slug);
  await getAssignableRole(db, actor, input.roleSlug);
  const retained = input.stationSlugs === undefined && input.status !== "removed"
    ? await db.station_memberships.findMany({
      where: { user_slug: slug, stations: { outlet_slug: { in: input.outletSlugs }, resource_slugs: { archived_at: null } } },
      select: { station_slug: true },
    })
    : [];
  const grants = { outletSlugs: input.outletSlugs, stationSlugs: input.stationSlugs ?? retained.map(({ station_slug }) => station_slug) };
  await verifyGrants(db, actor, grants);
  if (!account.active && input.status === "active") await assertQuotaAvailable(db, actor.businessSlug, "max_staff");
  await db.users.update({
    where: { slug }, data: { role_slug: input.roleSlug, active: input.status === "active", removed_at: input.status === "removed" ? new Date() : null },
  });
  await replaceGrants(db, slug, grants);
  await revokeUserSessions(db, slug);
  await db.staff_password_resets.deleteMany({ where: { user_slug: slug } });
  await db.staff_invitations.updateMany({
    where: { issued_by_slug: slug, accepted_at: null, revoked_at: null },
    data: { revoked_at: new Date() },
  });
  return membershipData(await db.users.findUniqueOrThrow({ where: { slug }, select: membershipSelect }));
}

export async function issuePasswordReset(db: DatabaseTransaction, actor: StaffSession, userSlug: string) {
  if (actor.roleSlug !== "role-owner") {
    throw new Problem(403, "PASSWORD_RESET_DENIED", "Only the business owner can issue a password reset");
  }
  const account = await managedAccount(db, actor, userSlug);
  if (!account.active) throw new Problem(409, "ACCOUNT_INACTIVE", "The staff account is inactive");

  const reference = newSlug("reset");
  const tokenHash = tokenDigest(issuedToken("password-reset", reference));
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await db.staff_password_resets.deleteMany({ where: { user_slug: userSlug } });
  await db.staff_password_resets.create({ data: { token_hash: tokenHash, user_slug: userSlug, expires_at: expiresAt } });
  return { reference, expiresAt: expiresAt.toISOString() };
}

function invalidReset() {
  return new Problem(400, "PASSWORD_RESET_INVALID", "The password reset is invalid or has expired");
}

export async function finishPasswordReset(token: string, password: string) {
  const hash = tokenDigest(token);
  const match = await prisma.staff_password_resets.findUnique({ where: { token_hash: hash } });
  if (!match || match.expires_at <= new Date()) throw invalidReset();
  const passwordHash = await hashPassword(password);

  await serializableTransaction(async (tx) => {
    const reset = await tx.staff_password_resets.findUnique({ where: { token_hash: hash } });
    if (!reset || reset.expires_at <= new Date() || !await loadStaffIdentity(tx, reset.user_slug)) throw invalidReset();
    await updatePassword(tx, reset.user_slug, passwordHash);
  });
}
