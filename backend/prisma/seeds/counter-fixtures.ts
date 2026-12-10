import type { DatabaseTransaction } from "@/infrastructure/database/transactions";

const menu = [
  { key: "espresso", name: "Espresso", category: "Coffee", station: "bar", price: 12_000 },
  { key: "latte", name: "Café Latte", category: "Coffee", station: "bar", price: 22_000 },
  { key: "lemon", name: "Iced Lemon Tea", category: "Cold drinks", station: "bar", price: 17_000 },
  { key: "toast", name: "Mushroom Toast", category: "Kitchen", station: "kitchen", price: 28_000 },
  { key: "sandwich", name: "Grilled Chicken Sandwich", category: "Kitchen", station: "kitchen", price: 34_000 },
  { key: "brownie", name: "Chocolate Brownie", category: "Bakery", station: "kitchen", price: 19_000 },
] as const;

export async function seedCounterFixtures(db: DatabaseTransaction, outlets: { name: string; slug: string }[]) {
  for (const outlet of outlets) {
    const suffix = outlet.name.toLowerCase();
    const bar = "station-bar-" + suffix;
    const kitchen = "station-kitchen-" + suffix;
    const register = "register-main-" + suffix;
    const latte = "product-latte-" + suffix;
    const large = "variant-latte-large-" + suffix;
    const oat = "option-latte-oat-" + suffix;
    const products = menu.map(({ key, name, category, station, price }) => ({
      slug: "product-" + key + "-" + suffix, outlet_slug: outlet.slug, name, category,
      station_slug: station === "bar" ? bar : kitchen, price_paisa: price,
    }));

    await db.resource_slugs.createMany({
      data: [
        { slug: bar, kind: "station" }, { slug: kitchen, kind: "station" },
        { slug: register, kind: "register" }, { slug: large, kind: "variant" }, { slug: oat, kind: "option" },
        ...products.map(({ slug }) => ({ slug, kind: "product" })),
      ],
      skipDuplicates: true,
    });
    await db.stations.createMany({
      data: [
        { slug: bar, outlet_slug: outlet.slug, name: "Espresso bar", kind: "bar" },
        { slug: kitchen, outlet_slug: outlet.slug, name: "Hot kitchen", kind: "kitchen" },
      ],
      skipDuplicates: true,
    });
    await db.registers.createMany({ data: [{ slug: register, outlet_slug: outlet.slug, name: "Main counter" }], skipDuplicates: true });
    await db.products.createMany({ data: products, skipDuplicates: true });
    await db.variants.createMany({
      data: [{ slug: large, product_slug: latte, name: "Large", price_paisa: 27_000 }], skipDuplicates: true,
    });
    await db.modifiers.createMany({
      data: [{ slug: oat, product_slug: latte, name: "Oat milk", price_paisa: 5_000 }], skipDuplicates: true,
    });

    const tables = [2, 4, 6].map((seats, index) => ({
      slug: `table-${suffix}-${index + 1}`, name: `Table ${index + 1}`, outlet_slug: outlet.slug, seats,
    }));
    const beans = `stock-coffee-beans-${suffix}`;
    await db.resource_slugs.createMany({
      data: [...tables.map(({ slug }) => ({ slug, kind: "table" })), { slug: beans, kind: "stock" }],
      skipDuplicates: true,
    });
    await db.dining_tables.createMany({ data: tables, skipDuplicates: true });
    const newStock = await db.stock_items.createMany({
      data: [{ slug: beans, outlet_slug: outlet.slug, name: "Coffee beans", unit: "g", quantity: 5000, threshold: 500 }],
      skipDuplicates: true,
    });
    if (newStock.count) await db.recipes.createMany({
      data: [latte, `product-espresso-${suffix}`].map((product_slug) => ({ product_slug, stock_slug: beans, quantity: 18 })),
      skipDuplicates: true,
    });

    if (suffix === "patan") {
      await db.station_memberships.createMany({
        data: [
          { user_slug: "user-demo-barista", station_slug: bar },
          { user_slug: "user-demo-expeditor", station_slug: bar },
          { user_slug: "user-demo-expeditor", station_slug: kitchen },
        ],
        skipDuplicates: true,
      });
    }
  }
}
