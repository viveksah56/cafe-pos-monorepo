import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";

export async function provisionOutletDefaults(db: DatabaseTransaction, outletSlug: string) {
  const registerSlug = newSlug("register");
  const barSlug = newSlug("station");
  const kitchenSlug = newSlug("station");

  await db.resource_slugs.createMany({
    data: [
      { slug: registerSlug, kind: "register" },
      { slug: barSlug, kind: "station" },
      { slug: kitchenSlug, kind: "station" },
    ],
  });
  await db.registers.create({
    data: { slug: registerSlug, outlet_slug: outletSlug, name: "Main counter" },
  });
  await db.stations.createMany({
    data: [
      { slug: barSlug, outlet_slug: outletSlug, name: "Espresso bar", kind: "bar" },
      { slug: kitchenSlug, outlet_slug: outletSlug, name: "Hot kitchen", kind: "kitchen" },
    ],
  });
}
