import { createHmac } from "node:crypto";
import { z } from "zod";
import { env } from "@/config/env";
import { Problem } from "@/error/index";
import type {
    GatewayAttempt, GatewayCheckoutPayload, GatewayConfig, GatewayVerificationResult, PaymentGatewayAdapter,
} from "@/modules/payments/gateways/gateway.types";

export const rupees = (paisa: number) => (paisa / 100).toFixed(2);

const lookupResponse = z.object({
    product_code: z.string(),
    transaction_uuid: z.string(),
    total_amount: z.union([z.number(), z.string()]),
    status: z.string(),
    ref_id: z.string().trim().min(1).max(100).nullish(),
});
const knownStatuses = new Set(["COMPLETE", "PENDING", "FULL_REFUND", "PARTIAL_REFUND", "AMBIGUOUS", "NOT_FOUND", "CANCELED"]);

export const esewaAdapter = {
    provider: "esewa",

    createCheckoutPayload(attempt: GatewayAttempt, config: GatewayConfig): GatewayCheckoutPayload {
        const amount = rupees(attempt.amount_paisa);
        const callback = env.PUBLIC_ORIGIN + "/payment-return";
        const signed = {
            total_amount: amount,
            transaction_uuid: attempt.slug,
            product_code: config.merchantId,
        };
        const signature = createHmac("sha256", config.secretKey)
            .update(Object.entries(signed).map(([key, value]) => `${key}=${value}`).join(","))
            .digest("base64");

        return {
            kind: "form",
            action: config.mode === "sandbox"
                ? "https://rc-epay.esewa.com.np/api/epay/main/v2/form"
                : "https://epay.esewa.com.np/api/epay/main/v2/form",
            fields: {
                ...signed,
                amount,
                tax_amount: "0",
                product_service_charge: "0",
                product_delivery_charge: "0",
                success_url: callback,
                failure_url: callback,
                signed_field_names: Object.keys(signed).join(","),
                signature,
            },
        };
    },

    async verifyPayment(attempt: GatewayAttempt, config: GatewayConfig, fetcher = fetch): Promise<GatewayVerificationResult> {
        const url = new URL(
            "/api/epay/transaction/status/",
            config.mode === "sandbox" ? "https://rc.esewa.com.np" : "https://esewa.com.np",
        );
        url.search = new URLSearchParams({
            product_code: config.merchantId,
            total_amount: rupees(attempt.amount_paisa),
            transaction_uuid: attempt.slug,
        }).toString();

        let body: unknown;
        try {
            const response = await fetcher(url, {
                signal: AbortSignal.timeout(5000),
                redirect: "error",
                headers: { Accept: "application/json" },
            });
            if (!response.ok) throw new Error("Provider unavailable");
            body = await response.json();
        } catch (cause) {
            if (cause instanceof Error && cause.name === "TimeoutError") {
                throw new Problem(504, "PAYMENT_PROVIDER_TIMEOUT", "The payment provider timed out. Check the tender before retrying.", { cause });
            }
            throw new Problem(502, "ESEWA_LOOKUP_FAILED", "Could not verify eSewa. The tender remains pending.");
        }

        const parsed = lookupResponse.safeParse(body);
        if (!parsed.success) throw new Problem(502, "ESEWA_LOOKUP_FAILED", "eSewa returned an incomplete status response.");

        const data = parsed.data;
        const amount = String(data.total_amount);
        if (
            data.product_code !== config.merchantId
            || data.transaction_uuid !== attempt.slug
            || !/^\d+(?:\.\d{1,2})?$/.test(amount)
            || Number(amount).toFixed(2) !== rupees(attempt.amount_paisa)
        ) {
            throw new Problem(409, "ESEWA_STATUS_MISMATCH", "The eSewa transaction details do not match this tender.");
        }
        if (data.status === "COMPLETE" && !data.ref_id) {
            throw new Problem(502, "ESEWA_LOOKUP_FAILED", "eSewa did not return a payment reference.");
        }

        const normalized = data.status === "COMPLETE"
            ? "COMPLETE"
            : data.status === "CANCELED"
                ? "CANCELED"
                : "PENDING";

        return {
            status: normalized,
            providerStatus: knownStatuses.has(data.status) ? data.status : "UNKNOWN",
            reference: data.ref_id ?? null,
        };
    },
} satisfies PaymentGatewayAdapter;
