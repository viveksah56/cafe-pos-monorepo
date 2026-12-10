import { Problem } from "@/error/index";
import type {
  GatewayAttempt,
  GatewayConfig,
  GatewayCheckoutPayload,
  GatewayVerificationResult,
  PaymentGatewayAdapter,
} from "@/modules/payments/gateways/gateway.types";

/**
 * NEPALPAY QR adapter scaffold (NCHL / acquirer contract).
 * Remains disabled until authorized acquirer/merchant API specifications,
 * sandbox credentials, and certification evidence are provided.
 */
export const nepalpayAdapter: PaymentGatewayAdapter = {
  provider: "nepalpay",
  capabilities: {
    dynamicQr: true,
    refunds: false,
    cancellation: false,
    notifications: true,
    settlementReconciliation: true,
  },
  createCheckoutPayload(_attempt: GatewayAttempt, _config: GatewayConfig): GatewayCheckoutPayload {
    throw new Problem(
      501,
      "GATEWAY_NOT_QUALIFIED",
      "NEPALPAY QR requires an authorized NCHL/acquirer API specification and sandbox qualification.",
    );
  },
  async verifyPayment(_attempt: GatewayAttempt, _config: GatewayConfig): Promise<GatewayVerificationResult> {
    throw new Problem(
      501,
      "GATEWAY_NOT_QUALIFIED",
      "NEPALPAY QR verification requires an authorized NCHL/acquirer API specification and sandbox qualification.",
    );
  },
};
