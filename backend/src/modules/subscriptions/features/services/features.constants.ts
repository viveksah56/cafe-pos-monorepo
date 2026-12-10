export const FEATURE_CATEGORIES = [
  "core_operations",
  "inventory",
  "payments_fiscal",
  "customer_management",
  "delivery",
  "business_admin",
] as const;
export type FeatureCategory = typeof FEATURE_CATEGORIES[number];

export const FEATURE_AVAILABILITY = ["enforced", "marketing_only", "planned"] as const;
export type FeatureAvailabilityStatus = typeof FEATURE_AVAILABILITY[number];

export type FeatureRegistryEntry = {
  key: string;
  category: FeatureCategory;
  displayName: string;
  description: string;
  availabilityStatus: FeatureAvailabilityStatus;
  isMandatory: boolean;
  displayOrder: number;
};

export type LimitRegistryEntry = {
  key: string;
  displayName: string;
  description: string;
  enforced: boolean;
  unit: string;
};

export const FEATURE_REGISTRY: readonly FeatureRegistryEntry[] = [
  // Core restaurant operations
  { key: "pos", category: "core_operations", displayName: "POS billing", description: "Counter point-of-sale billing, held orders, and cash drawer operations.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 10 },
  { key: "cash_payments", category: "core_operations", displayName: "Cash payments", description: "Mandatory cash tender settlement and receipt issuance.", availabilityStatus: "enforced", isMandatory: true, displayOrder: 20 },
  { key: "table_management", category: "core_operations", displayName: "Table management", description: "Dine-in floor map, table seating, rounds, and reservations.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 30 },
  { key: "kitchen_display", category: "core_operations", displayName: "Kitchen display", description: "Kitchen display stations, prep routing, and expo handoff.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 40 },
  { key: "guest_ordering", category: "core_operations", displayName: "QR guest ordering", description: "Table QR self-ordering and guest visit sessions.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 50 },
  { key: "multi_outlet", category: "core_operations", displayName: "Multi-outlet management", description: "Operate multiple branches under one business account.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 60 },

  // Inventory
  { key: "inventory", category: "inventory", displayName: "Basic inventory", description: "Ingredient stock items and live stock level adjustments.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 110 },
  { key: "advanced_inventory", category: "inventory", displayName: "Advanced inventory", description: "Menu item recipes, BOM deductions, and inter-outlet transfers.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 120 },
  { key: "procurement", category: "inventory", displayName: "Procurement", description: "Purchase orders, partial receiving, and replenishment.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 130 },
  { key: "supplier_management", category: "inventory", displayName: "Supplier management", description: "Vendor directory and supplier pricing terms.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 140 },

  // Payments and fiscal
  { key: "digital_payments", category: "payments_fiscal", displayName: "Digital payments", description: "Merchant-owned Khalti, eSewa, Fonepay, and NEPALPAY QR checkout.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 210 },
  { key: "payment_reconciliation", category: "payments_fiscal", displayName: "Payment reconciliation", description: "Mandatory settlement matching and payment recovery workflows.", availabilityStatus: "enforced", isMandatory: true, displayOrder: 220 },
  { key: "fiscal_integration", category: "payments_fiscal", displayName: "Fiscal integration", description: "Mandatory Nepal IRD CBMS fiscal invoice reporting.", availabilityStatus: "enforced", isMandatory: true, displayOrder: 230 },

  // Customer management
  { key: "customer_profiles", category: "customer_management", displayName: "Customer profiles", description: "Guest directory, visit history, and preferences.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 310 },
  { key: "loyalty_programs", category: "customer_management", displayName: "Loyalty programs", description: "Points ledger, tier accrual, and redemptions.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 320 },
  { key: "rewards", category: "customer_management", displayName: "Rewards", description: "Promotional reward vouchers and birthday perks.", availabilityStatus: "marketing_only", isMandatory: false, displayOrder: 330 },

  // Delivery
  { key: "delivery_management", category: "delivery", displayName: "Delivery management", description: "Delivery order lifecycle and dispatch tracking.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 410 },
  { key: "courier_dispatch", category: "delivery", displayName: "Courier dispatch", description: "Assign orders to in-house or partner couriers.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 420 },
  { key: "fleet_management", category: "delivery", displayName: "Fleet management", description: "Multi-zone courier fleet routing and live telemetry.", availabilityStatus: "planned", isMandatory: false, displayOrder: 430 },

  // Business administration
  { key: "advanced_reports", category: "business_admin", displayName: "Advanced reports", description: "Executive sales, margin, tax, and shift analytics.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 510 },
  { key: "audit_exports", category: "business_admin", displayName: "Audit exports", description: "Mandatory immutable audit trail and compliance exports.", availabilityStatus: "enforced", isMandatory: true, displayOrder: 520 },
  { key: "custom_branding", category: "business_admin", displayName: "Custom branding", description: "Custom café logo, receipt branding, and accent theme.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 530 },
  { key: "mobile_access", category: "business_admin", displayName: "Mobile access", description: "Flutter Android & iOS companion app access.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 540 },
  { key: "offline_selling", category: "business_admin", displayName: "Offline selling", description: "Queued offline POS orders with idempotent sync.", availabilityStatus: "enforced", isMandatory: false, displayOrder: 550 },
  { key: "priority_support", category: "business_admin", displayName: "Priority support", description: "Dedicated onboarding and priority SLA support.", availabilityStatus: "marketing_only", isMandatory: false, displayOrder: 560 },
];

export const LIMIT_REGISTRY: readonly LimitRegistryEntry[] = [
  { key: "max_outlets", displayName: "Outlets", description: "Maximum active café branches.", enforced: true, unit: "outlets" },
  { key: "max_staff", displayName: "Staff accounts", description: "Maximum active staff users.", enforced: true, unit: "staff" },
  { key: "max_registers", displayName: "Cash registers", description: "Maximum active POS cash registers.", enforced: true, unit: "registers" },
  { key: "max_devices", displayName: "POS & KDS devices", description: "Maximum enrolled terminals and KDS screens.", enforced: true, unit: "devices" },
  { key: "max_products", displayName: "Menu products", description: "Configured catalog item cap (advisory).", enforced: false, unit: "products" },
  { key: "max_tables", displayName: "Dining tables", description: "Configured dining table cap (advisory).", enforced: false, unit: "tables" },
  { key: "max_stations", displayName: "Kitchen stations", description: "Configured KDS station cap (advisory).", enforced: false, unit: "stations" },
  { key: "max_couriers", displayName: "Couriers", description: "Configured courier roster cap (advisory).", enforced: false, unit: "couriers" },
];

export const FEATURE_REGISTRY_BY_KEY = new Map(FEATURE_REGISTRY.map((f) => [f.key, f]));
export const LIMIT_REGISTRY_BY_KEY = new Map(LIMIT_REGISTRY.map((l) => [l.key, l]));
