import {
type GatewayMode,
type GatewayProvider
} from "@/config/constants";

export type GatewayAvailability = Record<GatewayProvider, GatewayMode | null>;

export type CheckoutPayload = (
  | { kind: "form"; action: string; fields: Record<string, string> }
  | { kind: "redirect"; url: string; expiresAt?: string }
) & { paymentLink?: { url: string; expiresAt: string } };

export type CustomerCheckout = CheckoutPayload & { amountPaisa: number; mode: GatewayMode; expiresAt: string };
