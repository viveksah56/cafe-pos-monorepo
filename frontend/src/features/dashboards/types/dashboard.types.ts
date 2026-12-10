
export type DashboardRange = "today" | "yesterday" | "7d";

export type DashboardSummary = {
  range?: DashboardRange;
  outlets: { slug: string; name: string; currency: string; time_zone: string }[];
  sales: { todayReceipts: number; todaySalesPaisa: number };
  executive: {
    netSalesPaisa: number;
    grossSalesPaisa: number;
    discountsPaisa: number;
    vatPaisa: number;
    fiscalDocsCount: number;
    avgTicketPaisa: number;
    counterAvgPaisa: number;
    dineInAvgPaisa: number;
    digitalSharePct: number;
    tenders: { method: string; amountPaisa: number; sharePct: number }[];
    outletMatrix: {
      slug: string;
      name: string;
      currency: string;
      registerCount: number;
      openDrawers: number;
      daySalesPaisa: number;
      dayReceipts: number;
      totalTables: number;
      occupiedTables: number;
      occupancyPct: number;
      openTickets: number;
      drawerVariancePaisa: number;
    }[];
    channelMix: { channel: string; receipts: number; salesPaisa: number; sharePct: number }[];
    hourlyDistribution: { hour: number; label: string; orders: number; salesPaisa: number }[];
    topItems: { name: string; quantity: number; revenuePaisa: number }[];
  };
  cashier: { openDrawers: number; openBillsCount: number; openBillsTotalPaisa: number };
  kitchen: { queued: number; preparing: number; ready: number };
  floor: {
    totalTables: number;
    occupiedTables: number;
    pendingGuestOrders: number;
    tables: { slug: string; name: string; seats: number; partySize: number; outletSlug: string }[];
  };
  manager: {
    scheduledOrders: number;
    lowStockCount: number;
    lowStockItems: { slug: string; name: string; quantity: number; threshold: number; unit: string; outlet_slug: string }[];
  };
  owner: { outletCount: number; activeStaffCount: number };
};
