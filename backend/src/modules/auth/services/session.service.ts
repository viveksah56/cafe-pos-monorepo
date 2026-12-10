import { timingSafeEqual } from "node:crypto";
import { prisma } from "../../../infrastructure/database/client.js";
import type { Prisma } from "@/prisma/generated/client";
import { Problem } from "@/error/index";
import { serializableTransaction, type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { newToken, tokenDigest, tokenSchema } from "@/shared/security/tokens";
import { hashPassword, verifyPassword } from "@/modules/auth/services/password";
import { rolePermissions } from "@/modules/access-control/services/roles";

export const cookieName = "cafe_pos_session";
export const sessionDuration = 8 * 60 * 60 * 1000;

export const staffUserInclude = {
  roles: { include: { resource_slugs: true } },
  resource_slugs: { select: { archived_at: true } },
  businesses: { select: { resource_slugs: { select: { archived_at: true } } } },
} as const;

type StaffUser = Prisma.usersGetPayload<{ include: typeof staffUserInclude }>;
export type StaffIdentity = NonNullable<Awaited<ReturnType<typeof staffIdentity>>>;
export type StaffSession = StaffIdentity & { csrfToken: string; expiresAt: string };

export async function staffIdentity(db: DatabaseTransaction, user: StaffUser) {
  const granted = rolePermissions(user.roles, user.business_slug);
  if (!user.active || user.removed_at || user.resource_slugs.archived_at
    || user.businesses.resource_slugs.archived_at || !granted) return null;

  const outlets = await db.outlets.findMany({
    where: {
      business_slug: user.business_slug,
      resource_slugs: { archived_at: null },
      ...(user.role_slug === "role-owner" ? {} : {
        outlet_memberships: { some: { user_slug: user.slug } },
      }),
    },
    select: { slug: true },
    orderBy: { slug: "asc" },
  });
  const outletSlugs = outlets.map((outlet) => outlet.slug);
  const stations = await db.stations.findMany({
    where: {
      outlet_slug: { in: outletSlugs },
      resource_slugs: { archived_at: null },
      ...(user.role_slug === "role-owner" ? {} : {
        station_memberships: { some: { user_slug: user.slug } },
      }),
    },
    select: { slug: true },
    orderBy: { slug: "asc" },
  });

  return {
    userSlug: user.slug,
    businessSlug: user.business_slug,
    displayName: user.name,
    roleSlug: user.role_slug,
    outletSlugs,
    stationSlugs: stations.map((station) => station.slug),
    permissions: granted,
  };
}

export async function loadStaffIdentity(db: DatabaseTransaction, slug: string) {
  const user = await db.users.findUnique({ where: { slug }, include: staffUserInclude });
  return user && staffIdentity(db, user);
}

function invalidCredentials() {
  return new Problem(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
}

function sessionRequired() {
  return new Problem(401, "SESSION_REQUIRED", "Sign in to continue");
}

export async function signIn(email: string, password: string, previousToken?: unknown) {
  const verified = await prisma.users.findUnique({ where: { email }, select: { slug: true, password_hash: true } });
  const valid = await verifyPassword(password, verified?.password_hash);
  if (!verified || !valid) throw invalidCredentials();

  return serializableTransaction(async (tx) => {
    const user = await tx.users.findUnique({ where: { slug: verified.slug }, include: staffUserInclude });
    if (!user || user.email !== email || user.password_hash !== verified.password_hash) throw invalidCredentials();
    const identity = await staffIdentity(tx, user);
    if (!identity) throw invalidCredentials();

    const token = newToken();
    const csrfToken = newToken();
    const expiresAt = new Date(Date.now() + sessionDuration);
    const previous = tokenSchema.safeParse(previousToken);
    if (previous.success) await revokeSession(previous.data, tx);
    await tx.staff_sessions.deleteMany({ where: { user_slug: user.slug, expires_at: { lte: new Date() } } });
    await tx.staff_sessions.create({
      data: { token_hash: tokenDigest(token), user_slug: user.slug, csrf_token: csrfToken, expires_at: expiresAt },
    });

    return { token, data: { ...identity, csrfToken, expiresAt: expiresAt.toISOString() } };
  });
}

export async function getSession(token: unknown, db: DatabaseTransaction = prisma): Promise<StaffSession> {
  const parsed = tokenSchema.safeParse(token);
  if (!parsed.success) throw sessionRequired();
  const session = await db.staff_sessions.findUnique({
    where: { token_hash: tokenDigest(parsed.data) },
    include: { users: { include: staffUserInclude } },
  });
  if (!session || session.expires_at <= new Date()) throw sessionRequired();
  const identity = await staffIdentity(db, session.users);
  if (!identity) throw sessionRequired();

  return { ...identity, csrfToken: session.csrf_token, expiresAt: session.expires_at.toISOString() };
}

export function verifyCsrf(actual: string | undefined, expected: string) {
  const token = tokenSchema.safeParse(actual);
  if (!token.success || !tokenSchema.safeParse(expected).success
    || !timingSafeEqual(Buffer.from(token.data), Buffer.from(expected))) {
    throw new Problem(403, "CSRF_INVALID", "The request could not be verified");
  }
}

export async function revokeSession(token: string, db: DatabaseTransaction = prisma) {
  await db.staff_sessions.deleteMany({ where: { token_hash: tokenDigest(token) } });
}

export async function revokeUserSessions(db: DatabaseTransaction, userSlug: string) {
  await db.staff_sessions.deleteMany({ where: { user_slug: userSlug } });
}

export async function updatePassword(db: DatabaseTransaction, userSlug: string, passwordHash: string) {
  await db.users.update({ where: { slug: userSlug }, data: { password_hash: passwordHash } });
  await revokeUserSessions(db, userSlug);
  await db.staff_password_resets.deleteMany({ where: { user_slug: userSlug } });
}

export async function changePassword(
  token: unknown,
  csrf: string | undefined,
  currentPassword: string,
  nextPassword: string,
) {
  const session = await getSession(token);
  verifyCsrf(csrf, session.csrfToken);
  const verified = await prisma.users.findUniqueOrThrow({
    where: { slug: session.userSlug },
    select: { password_hash: true },
  });
  if (!await verifyPassword(currentPassword, verified.password_hash)) {
    throw new Problem(403, "CURRENT_PASSWORD_INVALID", "Current password is incorrect");
  }
  if (currentPassword === nextPassword) throw new Problem(400, "PASSWORD_UNCHANGED", "Choose a different password");
  const passwordHash = await hashPassword(nextPassword);

  await serializableTransaction(async (tx) => {
    const actor = await getSession(token, tx);
    verifyCsrf(csrf, actor.csrfToken);
    const result = await tx.users.findUniqueOrThrow({
      where: { slug: actor.userSlug },
      select: { password_hash: true },
    });
    if (result.password_hash !== verified.password_hash) throw sessionRequired();
    await updatePassword(tx, actor.userSlug, passwordHash);
  });
}
