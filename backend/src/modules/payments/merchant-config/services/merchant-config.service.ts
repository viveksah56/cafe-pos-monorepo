import type { z } from "zod";
import type { Prisma } from "@/prisma/generated/client";
import { PaymentError } from "@/modules/payments/services/payment.errors";
import { AppError, Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { credentialScope, openCredential, sealCredential } from "@/modules/payments/credentials/credential.crypto";
import { assertMerchantGatewayMode, getGatewayAdapter, merchantConfigFromRow, supportedGatewayProviders } from "@/modules/payments/gateways/gateway.registry";
import { isGatewayProvider, type GatewayProvider } from "@/modules/payments/gateways/gateway.types";
import type { gatewayConfigInput } from "@/modules/payments/merchant-config/schema/merchant-config.schemas";

type GatewayInput = z.infer<typeof gatewayConfigInput>;

const gatewayProfileFields = {
  slug: true, outlet_slug: true, provider: true, mode: true, enabled: true, merchant_id: true, updated_at: true, config: true, secret_key: true,
} as const;

function credentialMetadata(config: Prisma.JsonValue) {
  const metadata = typeof config === "object" && config !== null && !Array.isArray(config) ? config : {};
  const version = metadata.credentialVersion;
  return {
    metadata,
    version: typeof version === "number" && Number.isSafeInteger(version) && version > 0 ? version : 1,
  };
}

function presentGateway(row: Prisma.outlet_payment_gatewaysGetPayload<{ select: typeof gatewayProfileFields }>) {
  let configurationStatus: "disabled" | "locally_configured" | "blocked" = "disabled";
  if (row.enabled) {
    configurationStatus = "blocked";
    if (isGatewayProvider(row.provider)) {
      try {
        merchantConfigFromRow(row.provider, row);
        configurationStatus = "locally_configured";
      } catch (error) {
        if (!(error instanceof AppError)) throw error;
      }
    }
  }
  return {
    slug: row.slug,
    provider: row.provider,
    mode: row.mode,
    enabled: row.enabled,
    merchantId: row.merchant_id,
    updatedAt: row.updated_at.toISOString(),
    credentialVersion: credentialMetadata(row.config).version,
    configurationStatus,
  };
}

export async function listMerchantGateways(db: DatabaseTransaction, outletSlug: string) {
  const rows = await db.outlet_payment_gateways.findMany({
    where: { outlet_slug: outletSlug },
    orderBy: { provider: "asc" },
    select: gatewayProfileFields,
  });
  return {
    data: rows.map(presentGateway),
    meta: { supportedProviders: supportedGatewayProviders() },
  };
}

export async function saveMerchantGateway(db: DatabaseTransaction, outletSlug: string, provider: GatewayProvider, input: GatewayInput) {
  getGatewayAdapter(provider);
  if (input.enabled) assertMerchantGatewayMode(provider, input.mode, input.merchantId);
  const existing = await db.outlet_payment_gateways.findUnique({
    where: { outlet_slug_provider: { outlet_slug: outletSlug, provider } },
    select: { slug: true, secret_key: true, merchant_id: true, mode: true, config: true },
  });
  const unchangedProfile = existing && existing.mode === input.mode && existing.merchant_id === input.merchantId;
  if (!input.secretKey && !unchangedProfile) throw new PaymentError("GATEWAY_SECRET_REQUIRED");

  const scope = credentialScope(outletSlug, provider, input.mode, input.merchantId);
  let sameSecret = Boolean(unchangedProfile && !input.secretKey);
  if (unchangedProfile && input.secretKey) {
    try {
      sameSecret = openCredential(existing.secret_key, scope) === input.secretKey;
    } catch (error) {
      // A replacement can repair broken storage only when there are no pending payments.
      if (!(error instanceof PaymentError)) throw error;
    }
  }
  const pending = await db.billing_tenders.count({ where: { outlet_slug: outletSlug, method: provider, status: "pending" } });
  if (pending && (!sameSecret || !input.enabled)) {
    throw new Problem(409, "GATEWAY_PENDING_TENDERS", "Resolve pending payments before changing gateway settings");
  }

  const encrypted = input.secretKey && !sameSecret ? sealCredential(input.secretKey, scope) : existing!.secret_key;
  if (!input.secretKey && input.enabled) openCredential(encrypted, scope);
  const revision = credentialMetadata(existing?.config ?? {});
  const config = { ...revision.metadata, credentialVersion: existing && !sameSecret ? revision.version + 1 : revision.version } as Prisma.InputJsonObject;
  const slug = existing?.slug ?? newSlug("gateway");
  const saved = await db.outlet_payment_gateways.upsert({
    where: { outlet_slug_provider: { outlet_slug: outletSlug, provider } },
    create: {
      slug,
      outlet_slug: outletSlug,
      provider,
      mode: input.mode,
      enabled: input.enabled,
      merchant_id: input.merchantId,
      secret_key: encrypted,
      config,
    },
    update: {
      mode: input.mode,
      enabled: input.enabled,
      merchant_id: input.merchantId,
      secret_key: encrypted,
      config,
      updated_at: new Date(),
    },
    select: gatewayProfileFields,
  });
  return presentGateway(saved);
}
