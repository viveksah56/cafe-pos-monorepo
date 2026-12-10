import { GATEWAY_PROVIDERS, type GatewayMode, type GatewayProvider } from "@/modules/payments/services/payments.constants";

export const gatewayProviders = GATEWAY_PROVIDERS;
export type { GatewayMode, GatewayProvider };

export function isGatewayProvider(method: string): method is GatewayProvider {
    return (gatewayProviders as readonly string[]).includes(method);
}

export type GatewayConfig = {
    provider: GatewayProvider;
    outletSlug: string;
    mode: GatewayMode;
    merchantId: string;
    secretKey: string;
    fingerprint: string;
};

export type GatewayAttempt = {
    slug: string;
    outlet_slug: string;
    amount_paisa: number;
    provider_profile: string | null;
    reference?: string | null;
};

export type GatewayCheckoutPayload =
    | { kind: "form"; action: string; fields: Record<string, string>; expiresAt?: string }
    | { kind: "redirect"; url: string; reference?: string; expiresAt?: string }
    | { kind: "dynamic_qr"; qrPayload: string; reference?: string; expiresAt?: string };

export type GatewayCapabilities = {
    dynamicQr: boolean;
    refunds: boolean;
    cancellation: boolean;
    notifications: boolean;
    settlementReconciliation: boolean;
};

export type GatewayVerificationResult = {
    status: "COMPLETE" | "CANCELED" | "PENDING";
    providerStatus: string;
    reference: string | null;
};

export interface PaymentGatewayAdapter {
    readonly provider: GatewayProvider;
    readonly capabilities?: GatewayCapabilities;
    createCheckoutPayload(
        attempt: GatewayAttempt,
        config: GatewayConfig,
        fetcher?: typeof fetch,
    ): Promise<GatewayCheckoutPayload> | GatewayCheckoutPayload;
    verifyPayment(
        attempt: GatewayAttempt,
        config: GatewayConfig,
        fetcher?: typeof fetch,
    ): Promise<GatewayVerificationResult>;
}
