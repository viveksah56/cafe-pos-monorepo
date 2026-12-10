import { enforcementEnabled, getEntitlements } from "@/modules/subscriptions/entitlements/services/entitlements.service";
import { paymentResponseCodes } from "@/modules/payments/services/payments.constants";
import { respond } from "@/shared/http/api-response";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import { extractDeviceInfo } from "@/modules/devices/services/device-info";
import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/client";
import { parseInput } from "@/shared/validation/input";
import { outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";
import { credentialDigest } from "@/modules/payments/credentials/credential.crypto";
import { listGatewayAvailability } from "@/modules/payments/gateways/gateway.registry";
import { gatewayProviders } from "@/modules/payments/gateways/gateway.types";
import { gatewayConfigInput } from "@/modules/payments/merchant-config/schema/merchant-config.schemas";
import { listMerchantGateways, saveMerchantGateway } from "@/modules/payments/merchant-config/services/merchant-config.service";

class MerchantConfigController {
  async methods(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "bill.view");
    if (enforcementEnabled() && !(await getEntitlements(prisma, actor.businessSlug)).features.digital_payments) {
      respond.success(res, { data: Object.fromEntries(gatewayProviders.map(provider => [provider, null])) });
      return;
    }
    respond.success(res, { data: await listGatewayAvailability(prisma, outletSlug) });
  }

  async listGateways(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "outlet.settings.view");
    respond.success(res, await listMerchantGateways(prisma, outletSlug));
  }

  async upsertGateway(req: Request, res: Response) {
    const provider = parseInput(z.enum(gatewayProviders), req.params.provider, "Unsupported payment gateway");
    const input = parseInput(gatewayConfigInput, req.body, "Invalid gateway configuration");
    const parameters = () => ({
      provider,
      mode: input.mode,
      enabled: input.enabled,
      merchantId: input.merchantId,
      credentialDigest: input.secretKey ? credentialDigest(input.secretKey) : null,
    });
    const data = await outletWrite(
      req, "outlet.settings.manage", "billing.gateway.upsert", parameters,
      async (db, actor, outletSlug) => {
        const saved = await saveMerchantGateway(db, outletSlug, provider, input);
        await recordAudit(db, {
          ...staffAuditActor(actor),
          outletSlug,
          action: "payment.gateway_configured",
          requiredPermission: "outlet.settings.manage",
          outcome: "success",
          targetKind: "payment_gateway",
          targetSlug: saved.slug,
          device: extractDeviceInfo(req),
          metadata: { provider, mode: saved.mode, enabled: saved.enabled, secretReplaced: Boolean(input.secretKey) },
        });
        return saved;
      },
    );
    respond.success(res, { code: paymentResponseCodes.GATEWAY_CONFIGURED, message: "Payment gateway configured", data });
  }
}

export default new MerchantConfigController();
