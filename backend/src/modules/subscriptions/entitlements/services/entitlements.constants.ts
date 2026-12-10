export const features = [
  "pos",
  "cash_payments",
  "kitchen_display",
  "table_management",
  "guest_ordering",
  "multi_outlet",
  "inventory",
  "advanced_inventory",
  "procurement",
  "supplier_management",
  "digital_payments",
  "payment_reconciliation",
  "fiscal_integration",
  "customer_profiles",
  "loyalty_programs",
  "rewards",
  "delivery_management",
  "courier_dispatch",
  "fleet_management",
  "advanced_reports",
  "audit_exports",
  "custom_branding",
  "mobile_access",
  "offline_selling",
  "priority_support",
] as const;
export type Feature = typeof features[number];

export const limits = ["max_outlets", "max_staff", "max_registers", "max_devices"] as const;
export type PlanLimit = typeof limits[number];

export const configuredLimits = [
  ...limits,
  "max_products",
  "max_tables",
  "max_stations",
  "max_couriers",
] as const;
export type ConfiguredLimit = typeof configuredLimits[number];

export const mandatoryFeatures = new Set<Feature>([
  "cash_payments",
  "payment_reconciliation",
  "fiscal_integration",
  "audit_exports",
]);

const aliases: Record<string, Feature | ConfiguredLimit> = {
  maxOutlets: "max_outlets",
  maxStaff: "max_staff",
  maxRegisters: "max_registers",
  maxDevices: "max_devices",
  maxProducts: "max_products",
  maxTables: "max_tables",
  maxStations: "max_stations",
  maxCouriers: "max_couriers",
  advancedReports: "advanced_reports",
  reports: "advanced_reports",
};
const planKeys = new Set<string>([...features, ...configuredLimits]);

export function canonicalPlanKey(key: string) {
  return (Object.hasOwn(aliases, key) ? aliases[key] : planKeys.has(key) ? key : undefined) as
    | Feature
    | ConfiguredLimit
    | undefined;
}

export function isLimit(key: Feature | ConfiguredLimit): key is ConfiguredLimit {
  return (configuredLimits as readonly string[]).includes(key);
}

// Commands absent from this map are outside the commercial feature gate.
// Mandatory security, statutory fiscal, and financial recovery operations are never gated.
export const operationFeatures: Readonly<Partial<Record<string, Feature>>> = {
  "counter.sale": "pos",
  "billing.counter.open": "pos",
  "counter.drawer.open": "pos",
  "counter.product.create": "pos",
  "counter.product.availability": "pos",
  "hold.save": "pos",
  "fulfillment.schedule": "pos",
  "station.create": "kitchen_display",
  "station.rename": "kitchen_display",
  "table.create": "table_management",
  "table.seat": "table_management",
  "table.send_round": "table_management",
  "reservation.book": "table_management",
  "guest.issue_visit": "guest_ordering",
  "stock.create": "inventory",
  "stock.adjust": "inventory",
  "stock.recipe": "advanced_inventory",
  "transfer.create": "advanced_inventory",
  "purchase.create": "procurement",
  "supplier.create": "procurement",
};
