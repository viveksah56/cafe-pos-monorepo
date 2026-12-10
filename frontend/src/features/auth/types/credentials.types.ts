import type { saleCurrency } from "@/lib/money";

export type SignInCredentials = {
  identifier: string;
  password: string;
  rememberDevice: boolean;
};

export type RegisterTenantInput = {
  businessName: string;
  outletName: string;
  timeZone: string;
  currency: typeof saleCurrency;
  ownerName: string;
  email: string;
  subscription?: { priceSlug: string; startTrial: boolean };
  password: string;
  rememberDevice: boolean;
};
