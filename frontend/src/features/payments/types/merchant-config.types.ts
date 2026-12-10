import type { GatewayMode,GatewayProvider } from "@/features/billing/types/billing.types";

export type GatewayRow = {
  slug: string;
  provider: GatewayProvider;
  mode: GatewayMode;
  enabled: boolean;
  merchantId: string;
  updatedAt: string;
  credentialVersion: number;
  configurationStatus: "locally_configured" | "disabled" | "blocked";
};
