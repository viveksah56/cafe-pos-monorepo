import { createHash } from "node:crypto";
import { openCredential, credentialScope } from "@/modules/payments/credentials/credential.crypto";
import { env } from "@/config/env";
import { prisma } from "../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { esewaAdapter } from "@/modules/payments/gateways/esewa/esewa.adapter";
import {
  gatewayProviders, type GatewayAttempt, type GatewayConfig, type GatewayMode, type GatewayProvider, type PaymentGatewayAdapter,
} from "@/modules/payments/gateways/gateway.types";
import { khaltiAdapter } from "@/modules/payments/gateways/khalti/khalti.adapter";

const adapters = new Map<GatewayProvider, PaymentGatewayAdapter>([
    ["esewa", esewaAdapter],
    ["khalti", khaltiAdapter],
]);

export function merchantPaymentScope(config: Pick<GatewayConfig, "provider" | "mode" | "merchantId">) {
    return createHash("sha256").update(JSON.stringify([config.provider, config.mode, config.merchantId])).digest("hex");
}

export function buildProfileFingerprint(outletSlug: string, provider: GatewayProvider, mode: GatewayMode, merchantId: string) {
    return createHash("sha256").update(JSON.stringify([outletSlug, provider, mode, merchantId])).digest("hex");
}

export function supportedGatewayProviders() {
    return [...adapters.keys()];
}

export function assertMerchantGatewayMode(
    provider: GatewayProvider,
    mode: string,
    merchantId: string,
    policy: Pick<typeof env, "NODE_ENV" | "PUBLIC_ORIGIN" | "QUALIFIED_LIVE_PAYMENT_PROVIDERS"> = env,
): asserts mode is GatewayMode {
    if (mode !== "sandbox" && mode !== "live") {
        throw new Problem(503, "GATEWAY_UNAVAILABLE", "This merchant payment profile has an invalid mode.");
    }
    if (policy.NODE_ENV === "production" && (mode !== "live" ||
        !policy.QUALIFIED_LIVE_PAYMENT_PROVIDERS.some(qualified => qualified === provider))) {
        throw new Problem(503, "GATEWAY_UNAVAILABLE", "This gateway mode is unavailable on this production deployment.");
    }
    if (mode === "live" && (!policy.PUBLIC_ORIGIN.startsWith("https://") || (provider === "esewa" && merchantId === "EPAYTEST"))) {
        throw new Problem(503, "GATEWAY_UNAVAILABLE", `Live ${provider} requires approved merchant credentials and HTTPS.`);
    }
}

export function getGatewayAdapter(provider: GatewayProvider): PaymentGatewayAdapter {
    const adapter = adapters.get(provider);
    if (!adapter) {
        throw new Problem(501, "GATEWAY_NOT_IMPLEMENTED", `Gateway adapter for ${provider} is not registered.`);
    }
    return adapter;
}

type MerchantGatewayRow = {
    outlet_slug: string;
    enabled: boolean;
    mode: string;
    merchant_id: string;
    secret_key: string;
};

export function merchantConfigFromRow(provider: GatewayProvider, row: MerchantGatewayRow): GatewayConfig {
    getGatewayAdapter(provider);
    if (!env.ENABLE_MERCHANT_PAYMENTS || !row.enabled) {
        throw new Problem(503, "GATEWAY_UNAVAILABLE", "Merchant payments are disabled for this outlet or deployment.");
    }
    const { mode, merchant_id: merchantId, outlet_slug: outletSlug } = row;
    assertMerchantGatewayMode(provider, mode, merchantId);
    return {
        provider,
        outletSlug,
        mode,
        merchantId,
        secretKey: openCredential(row.secret_key, credentialScope(outletSlug, provider, mode, merchantId)),
        fingerprint: buildProfileFingerprint(outletSlug, provider, mode, merchantId),
    };
}

export async function resolveGatewayConfig(
    db: DatabaseTransaction | typeof prisma,
    outletSlug: string,
    provider: GatewayProvider,
    required = true,
): Promise<GatewayConfig | null> {
    if (!adapters.has(provider)) {
        if (!required) return null;
        getGatewayAdapter(provider);
    }
    if (!env.ENABLE_MERCHANT_PAYMENTS) {
        if (!required) return null;
        throw new Problem(503, "GATEWAY_UNAVAILABLE", "Merchant payments are disabled on this deployment.");
    }
    const row = await db.outlet_payment_gateways.findUnique({
        where: { outlet_slug_provider: { outlet_slug: outletSlug, provider } },
    });
    if (row) {
        try {
            return merchantConfigFromRow(provider, row);
        } catch (error) {
            if (required) throw error;
        }
    }
    if (!required) return null;
    throw new Problem(503, "GATEWAY_UNAVAILABLE", `${provider} is unavailable for this outlet.`);
}

export async function listGatewayAvailability(db: DatabaseTransaction | typeof prisma, outletSlug: string) {
    const entries = await Promise.all(
        gatewayProviders.map(async (provider) => {
            const cfg = await resolveGatewayConfig(db, outletSlug, provider, false);
            return [provider, cfg ? cfg.mode : null] as const;
        }),
    );
    return Object.fromEntries(entries) as Record<GatewayProvider, GatewayMode | null>;
}

export async function assertAttemptGatewayConfig(
    db: DatabaseTransaction | typeof prisma,
    provider: GatewayProvider,
    attempt: GatewayAttempt,
): Promise<GatewayConfig> {
    const config = (await resolveGatewayConfig(db, attempt.outlet_slug, provider, true))!;
    if (config.fingerprint !== attempt.provider_profile) {
        throw new Problem(409, "GATEWAY_PROFILE_CHANGED", `Restore the original ${provider} merchant profile before verifying this tender.`);
    }
    return config;
}
