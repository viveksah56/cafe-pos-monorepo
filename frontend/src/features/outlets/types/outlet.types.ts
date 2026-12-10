import type { saleCurrency } from "@/lib/money";

export type OutletStats = {
  registers: number;
  openDrawers: number;
  tables: number;
  occupiedTables: number;
  activeOrders: number;
  todayReceipts: number;
  todaySalesPaisa: number;
  lowStockItems: number;
  enabledGateways: string[];
};

export type Outlet = {
  slug: string;
  name: string;
  timeZone: string;
  currency: string;
  businessDate: string;
  taxEnabled: boolean;
  taxLabel: string;
  taxRateBps: number;
  taxInclusive: boolean;
  taxId: string | null;
  receiptHeader: string | null;
  receiptFooter: string | null;
  receiptShowTaxId: boolean;
  stats?: OutletStats;
};

export type CreateOutletInput = {
  name: string;
  timeZone: string;
  currency: typeof saleCurrency;
  taxEnabled: boolean;
  taxLabel: string;
  taxRateBps: number;
  taxInclusive: boolean;
  taxId: string | null;
  receiptHeader: string | null;
  receiptFooter: string | null;
  receiptShowTaxId: boolean;
  seedDefaults?: boolean;
};

export type UpdateOutletInput = Partial<Omit<CreateOutletInput, "seedDefaults">>;
