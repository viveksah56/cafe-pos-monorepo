export const DEFAULT_TIME_ZONE = "Asia/Kathmandu";
export const DEFAULT_CURRENCY = "NPR";

export const GATEWAY_PROVIDERS = ["esewa", "khalti", "fonepay", "stripe"] as const;
export type GatewayProvider = (typeof GATEWAY_PROVIDERS)[number];

export const GATEWAY_MODES = ["sandbox", "live"] as const;
export type GatewayMode = (typeof GATEWAY_MODES)[number];

export const OFFLINE_PAYMENT_METHODS = ["cash", "card_terminal", "bank_transfer"] as const;
export const PAYMENT_METHODS = [...OFFLINE_PAYMENT_METHODS, ...GATEWAY_PROVIDERS] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const SETTLEMENT_METHODS = ["card_terminal", "bank_transfer", ...GATEWAY_PROVIDERS] as const;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  card_terminal: "Card terminal",
  bank_transfer: "Bank transfer",
  esewa: "eSewa",
  khalti: "Khalti",
  fonepay: "Fonepay",
  stripe: "Stripe",
};
