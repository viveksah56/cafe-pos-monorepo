import { z } from "zod";
import { env } from "@/config/env";
import { Problem } from "@/error/index";
import { KHALTI_MIN_AMOUNT_PAISA } from "@/modules/payments/services/payments.constants";
import { PaymentError } from "@/modules/payments/services/payment.errors";
import type {
    GatewayAttempt, GatewayCheckoutPayload, GatewayConfig, GatewayVerificationResult, PaymentGatewayAdapter,
} from "@/modules/payments/gateways/gateway.types";

const initiateResponse = z.object({
    pidx: z.string().trim().min(1).max(100),
    expires_at: z.iso.datetime({ offset: true }).optional(),
    expires_in: z.number().int().positive().max(86_400).optional(),
    payment_url: z.url({ protocol: /^https$/ }),
});

const lookupResponse = z.object({
    pidx: z.string(),
    total_amount: z.number().int().positive(),
    status: z.string(),
    transaction_id: z.string().trim().min(1).max(100).nullish(),
    refunded: z.boolean().optional(),
});
const knownStatuses = new Set(["Completed", "Pending", "Initiated", "Refunded", "Partially Refunded", "Expired", "User canceled"]);

export const khaltiAdapter = {
    provider: "khalti",

    async createCheckoutPayload(
        attempt: GatewayAttempt,
        config: GatewayConfig,
        fetcher = fetch,
    ): Promise<GatewayCheckoutPayload> {
        if (attempt.amount_paisa < KHALTI_MIN_AMOUNT_PAISA) throw new PaymentError("KHALTI_AMOUNT_TOO_LOW");
        const base = config.mode === "sandbox" ? "https://dev.khalti.com" : "https://khalti.com";
        const callback = env.PUBLIC_ORIGIN + "/payment-return";
        let body: unknown;
        try {
            const response = await fetcher(`${base}/api/v2/epayment/initiate/`, {
                method: "POST",
                signal: AbortSignal.timeout(5000),
                redirect: "error",
                headers: {
                    Authorization: `Key ${config.secretKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    return_url: callback,
                    website_url: env.PUBLIC_ORIGIN,
                    amount: attempt.amount_paisa,
                    purchase_order_id: attempt.slug,
                    purchase_order_name: `Cafe Pos ${attempt.slug}`,
                }),
            });
            if (!response.ok) throw new Error("Khalti initiate failed");
            body = await response.json();
        } catch (cause) {
            if (cause instanceof Error && cause.name === "TimeoutError") {
                throw new Problem(504, "PAYMENT_PROVIDER_TIMEOUT", "The payment provider timed out. Check the tender before retrying.", { cause });
            }
            throw new Problem(502, "KHALTI_UNAVAILABLE", "Could not start Khalti checkout.");
        }
        const parsed = initiateResponse.safeParse(body);
        if (!parsed.success) throw new Problem(502, "KHALTI_UNAVAILABLE", "Khalti returned an invalid checkout response.");
        const { expires_at, expires_in, payment_url, pidx } = parsed.data;
        const url = new URL(payment_url);
        const host = config.mode === "sandbox" ? "test-pay.khalti.com" : "pay.khalti.com";
        const linkedReference = url.searchParams.get("pidx");
        if (url.hostname !== host || url.username || url.password || url.port ||
            (linkedReference !== null && linkedReference !== pidx)) {
            throw new Problem(502, "KHALTI_UNAVAILABLE", "Khalti returned an invalid checkout link.");
        }
        const expiry = expires_at ? Date.parse(expires_at) : expires_in ? Date.now() + expires_in * 1000 : 0;
        if (expiry <= Date.now()) throw new Problem(502, "KHALTI_UNAVAILABLE", "Khalti returned an expired or undated link.");
        return { kind: "redirect", url: payment_url, reference: pidx, expiresAt: new Date(expiry).toISOString() };
    },

    async verifyPayment(attempt: GatewayAttempt, config: GatewayConfig, fetcher = fetch): Promise<GatewayVerificationResult> {
        const pidx = attempt.reference;
        if (!pidx) throw new Problem(409, "KHALTI_PIDX_REQUIRED", "Initiate Khalti checkout before verifying.");
        const base = config.mode === "sandbox" ? "https://dev.khalti.com" : "https://khalti.com";
        let body: unknown;
        let terminalResponse = false;
        try {
            const response = await fetcher(`${base}/api/v2/epayment/lookup/`, {
                method: "POST",
                signal: AbortSignal.timeout(5000),
                redirect: "error",
                headers: {
                    Authorization: `Key ${config.secretKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ pidx }),
            });
            terminalResponse = response.status === 400;
            if (!response.ok && !terminalResponse) throw new Error("Khalti lookup failed");
            body = await response.json();
        } catch (cause) {
            if (cause instanceof Error && cause.name === "TimeoutError") {
                throw new Problem(504, "PAYMENT_PROVIDER_TIMEOUT", "The payment provider timed out. Check the tender before retrying.", { cause });
            }
            throw new Problem(502, "KHALTI_LOOKUP_FAILED", "Could not verify Khalti. The tender remains pending.");
        }
        const parsed = lookupResponse.safeParse(body);
        if (!parsed.success || (terminalResponse && !["Expired", "User canceled"].includes(parsed.data.status))) {
            throw new Problem(502, "KHALTI_LOOKUP_FAILED", "Khalti returned an incomplete status response.");
        }
        if (parsed.data.pidx !== pidx || parsed.data.total_amount !== attempt.amount_paisa) {
            throw new Problem(409, "KHALTI_STATUS_MISMATCH", "The Khalti transaction amount does not match this tender.");
        }
        if (parsed.data.status === "Completed" && (!parsed.data.transaction_id || parsed.data.refunded === true)) {
            throw new Problem(502, "KHALTI_LOOKUP_FAILED", "Khalti returned inconsistent completion details.");
        }
        const status = parsed.data.status === "Completed"
            ? "COMPLETE"
            : parsed.data.status === "User canceled" || parsed.data.status === "Expired"
                ? "CANCELED"
                : "PENDING";
        return {
            status,
            providerStatus: knownStatuses.has(parsed.data.status) ? parsed.data.status : "UNKNOWN",
            reference: parsed.data.transaction_id ?? pidx,
        };
    },
} satisfies PaymentGatewayAdapter;
