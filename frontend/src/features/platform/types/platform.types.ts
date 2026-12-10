
export type PlatformOverview = {
  metrics: {
    totalTenants: number;
    activeTenants: number;
    suspendedTenants: number;
    totalOutlets: number;
    totalUsers: number;
    activeUsers: number;
    openDrawers: number;
    activeOrders: number;
    totalReceipts: number;
    grossVolumePaisa: number;
    auditEvents: number;
    deniedEvents: number;
  };
  tenants: {
    slug: string;
    name: string;
    tagline: string | null;
    supportEmail: string | null;
    status: "active" | "suspended";
    createdAt: string;
    outlets: number;
    users: number;
  }[];
};
