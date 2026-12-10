import { saleCurrency } from "@/shared/money/currency";
import { respond } from "@/shared/http/api-response";
import { timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import { env } from "@/config/env";
import { prisma } from "@/infrastructure/database/client";
import { PaymentError } from "@/modules/payments/services/payment.errors";
import { issuedToken, tokenSchema } from "@/shared/security/tokens";
import { slugSchema } from "@/shared/validation/input";
import { assertAttemptGatewayConfig } from "@/modules/payments/gateways/gateway.registry";
import { esewaAdapter } from "@/modules/payments/gateways/esewa/esewa.adapter";

export function createCheckoutLink(tenderSlug: string, checkoutExpiry?: string) {
  if (!env.AUTH_TOKEN_SECRET) return undefined;
  const expiry = checkoutExpiry ? Math.floor(Date.parse(checkoutExpiry) / 1000) : Math.floor(Date.now() / 1000) + 600;
  const reference = `${tenderSlug}.${expiry}`;
  const token = `${reference}.${issuedToken("payment-checkout", reference)}`;
  return { url: `${env.PUBLIC_ORIGIN}/pay#${token}`, expiresAt: new Date(expiry * 1000).toISOString() };
}

export async function readCheckoutLink(req: Request, res: Response) {
  const token = req.get("authorization")?.match(/^Bearer (\S{1,140})$/i)?.[1];
  const parts = token?.split(".");
  const [slug, expiry, signature] = parts ?? [];
  const expiryTime = Number(expiry);
  const unavailable = () => new PaymentError("CHECKOUT_LINK_UNAVAILABLE");
  if (parts?.length !== 3 || !slugSchema.safeParse(slug).success || !/^\d{10}$/.test(expiry ?? "") ||
    expiryTime <= Math.floor(Date.now() / 1000) || !tokenSchema.safeParse(signature).success) throw unavailable();
  const expected = issuedToken("payment-checkout", `${slug}.${expiry}`);
  if (!timingSafeEqual(Buffer.from(signature!), Buffer.from(expected))) throw unavailable();

  const tender = await prisma.billing_tenders.findFirst({
    where: {
      slug, method: "esewa", status: "pending", checkout_state: "ready", review_reason: null,
      OR: [{ checkout_expires_at: null }, { checkout_expires_at: { gt: new Date() } }],
      outlets: { tax_enabled: false, currency: saleCurrency, resource_slugs: { archived_at: null }, businesses: { resource_slugs: { archived_at: null } } },
    },
    select: {
      slug: true, outlet_slug: true, amount_paisa: true, provider_profile: true,
      bills: { select: { orders: { select: { outlet_slug: true } } } },
    },
  });
  if (!tender || tender.bills.orders.outlet_slug !== tender.outlet_slug) throw unavailable();
  const config = await assertAttemptGatewayConfig(prisma, "esewa", tender);
  const payload = await esewaAdapter.createCheckoutPayload(tender, config);
  respond.success(res, { data: { amountPaisa: tender.amount_paisa, mode: config.mode, expiresAt: new Date(expiryTime * 1000).toISOString(), ...payload } });
}
