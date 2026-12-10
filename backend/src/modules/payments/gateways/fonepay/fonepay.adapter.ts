import { Problem } from "@/error/index";
import type {
  GatewayAttempt,
  GatewayConfig,
  GatewayCheckoutPayload,
  GatewayVerificationResult,
  PaymentGatewayAdapter,
} from "@/modules/payments/gateways/gateway.types";

/**
 * Fonepay dynamic QR adapter scaffold.
 * Remains disabled until authorized merchant API specifications,
 * sandbox credentials, and certification evidence are provided.
 */
export const fonepayAdapter: PaymentGatewayAdapter = {
  provider: "fonepay",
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
      "Fonepay dynamic QR requires an authorized merchant API specification and sandbox qualification.",
    );
  },
  async verifyPayment(_attempt: GatewayAttempt, _config: GatewayConfig): Promise<GatewayVerificationResult> {
    throw new Problem(
      501,
      "GATEWAY_NOT_QUALIFIED",
      "Fonepay verification requires an authorized merchant API specification and sandbox qualification.",
    );
  },
};
