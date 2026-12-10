import { ensureRolePresets } from "@/modules/access-control/services/role-presets.service";
import { z } from "zod";
import { env } from "@/config/env";
import { prisma } from "../../src/infrastructure/database/client.js";
import { hashPassword } from "@/modules/auth/services/password";
import { rolePresets } from "@/modules/access-control/services/roles";
import { seedCounterFixtures } from "./counter-fixtures.js";

const businessSlug = "business-cafe-pos-5g3k9m2r7q4w";
const patan = { slug: "outlet-patan-4n8q3m7r2k5v", name: "Patan", business_slug: businessSlug };
const thamel = { slug: "outlet-thamel-5g3k9m2r7q4v", name: "Thamel", business_slug: businessSlug };
const outlets = [patan, thamel];

const demoAccounts = {
  "role-platform-admin": { alias: "platform", outlets: [] },
  "role-owner": { alias: "owner", outlets: [] },
  "role-outlet-admin": { alias: "admin", outlets },
  "role-shift-manager": { alias: "manager", outlets: [patan] },
  "role-cashier": { alias: "cashier", outlets: [patan] },
  "role-server": { alias: "server", outlets: [patan] },
  "role-kitchen": { alias: "barista", outlets: [patan] },
  "role-expeditor": { alias: "expeditor", outlets: [patan] },
  "role-stock-clerk": { alias: "stock", outlets: [patan] },
  "role-finance": { alias: "finance", outlets },
  "role-customer": { alias: "customer", outlets: [] },
  "role-device": { alias: "device", outlets: [] },
} satisfies Record<keyof typeof rolePresets, { alias: string; outlets: typeof outlets }>;

async function seed() {
  const connection = new URL(env.DATABASE_URL);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(connection.hostname);
  if (!local || connection.pathname !== "/cafe_pos_db" || env.NODE_ENV !== "development") {
    throw new Error("Run the demo seed with NODE_ENV=development against the local cafe_pos_db database");
  }

  const password = z.string().min(8).max(512).parse(process.env.DEMO_PASSWORD);
  const accounts = await Promise.all(
    (Object.keys(rolePresets) as (keyof typeof rolePresets)[]).map(async (role) => {
      const { alias, outlets: assignedOutlets } = demoAccounts[role];
      return {
        user: {
          slug: "user-demo-" + alias,
          business_slug: businessSlug,
          role_slug: role,
          email: alias + "@gmail.com",
          name: "Cafe " + rolePresets[role],
          password_hash: await hashPassword(password),
        },
        assignedOutlets,
      };
    }),
  );

  await prisma.$transaction(async (tx) => {
    await ensureRolePresets(tx);
    await tx.resource_slugs.createMany({
      data: [
        { slug: businessSlug, kind: "business" },
        ...outlets.map(({ slug }) => ({ slug, kind: "outlet" })),
        ...accounts.map(({ user }) => ({ slug: user.slug, kind: "user" })),
      ],
      skipDuplicates: true,
    });
    await tx.businesses.upsert({
      where: { slug: businessSlug },
      create: { slug: businessSlug, name: "Cafe Pos" },
      update: {},
    });
    await tx.outlets.createMany({ data: outlets, skipDuplicates: true });
    for (const { user } of accounts) {
      await tx.users.upsert({ where: { slug: user.slug }, create: user, update: {} });
    }
    await tx.outlet_memberships.createMany({
      data: accounts.flatMap(({ user, assignedOutlets }) =>
        assignedOutlets.map(({ slug }) => ({ user_slug: user.slug, outlet_slug: slug })),
      ),
      skipDuplicates: true,
    });
    await seedCounterFixtures(tx, outlets);
  });
  console.info(`Seeded ${accounts.length} role accounts, ${outlets.length} outlets, and their counter fixtures.`);
}

await seed().finally(() => prisma.$disconnect());
