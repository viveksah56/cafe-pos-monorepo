import { useEffect,useRef,useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { Alert,AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Session } from "@/features/auth/types/session.types";
import { counterKey } from "@/features/pos/hooks/use-counter";
import { money } from "@/lib/money";
import { paymentService } from "@/features/payments/api/payments.api";
import { OperationDialog } from "@/components/dialogs/operation-dialog";
import { paymentReviewGuidance } from "@/features/payments/types/payment-recovery.types";
import { errorMessage } from "@/lib/api";
import { tenderLabel,type PaymentMethod } from "@/features/billing/types/billing.types";

export function GatewayCheckoutDialog({ session, outlet, slug, method, amountPaisa, close }: {
  session: Session; outlet: string; slug: string; method: PaymentMethod; amountPaisa: number; close: () => void;
}) {
  const endpoint = "/billing/tenders/" + slug + "/checkout";
  const isEsewa = method === "esewa";
  const query = useQuery({
    queryKey: [...counterKey(session, outlet), endpoint],
    queryFn: ({ signal }) => paymentService.loadTenderCheckout(outlet, slug, method, session.csrfToken, signal),
    staleTime: isEsewa ? 0 : undefined,
    gcTime: isEsewa ? 0 : undefined,
    retry: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });
  const link = query.data?.paymentLink;
  const redirect = query.data?.kind === "redirect" ? query.data : undefined;
  const expiresAt = link?.expiresAt ?? redirect?.expiresAt;
  const checkoutUrl = link?.url ?? redirect?.url;
  const [expiredLink, setExpiredLink] = useState<string>();
  const sentForm = useRef(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const expired = Boolean(checkoutUrl && (expiredLink === checkoutUrl || (expiresAt && Date.parse(expiresAt) <= Date.now())));
  const useLocalAddress = link && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(link.url).hostname);

  useEffect(() => {
    if (!checkoutUrl || !expiresAt) return;
    const timer = window.setTimeout(() => setExpiredLink(checkoutUrl), Math.max(0, Date.parse(expiresAt) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [checkoutUrl, expiresAt]);

  return <OperationDialog
    title={isEsewa ? "Payment QR" : `${tenderLabel[method]} checkout`}
    description={`${money(amountPaisa)} via ${tenderLabel[method]}. Verify the provider status after the customer pays.`}
    open
    disabled={!query.data || query.isFetching || query.isError || expired || formSubmitted}
    onOpenChange={(open) => { if (!open) close(); }}
    submit={() => {
      const checkout = query.data;
      if (!checkout) return;
      if (checkout.kind === "redirect") {
        window.open(checkout.url, "_blank", "noopener,noreferrer");
        return;
      }
      if (sentForm.current) return;
      sentForm.current = true;
      setFormSubmitted(true);
      const form = document.createElement("form");
      form.method = "POST";
      form.action = checkout.action;
      form.target = "_blank";
      form.rel = "noopener noreferrer";
      for (const [name, value] of Object.entries(checkout.fields)) {
        const field = document.createElement("input");
        field.type = "hidden";
        field.name = name;
        field.value = value;
        form.append(field);
      }
      document.body.append(form);
      form.submit();
      form.remove();
    }}
    confirm={`Open ${tenderLabel[method]}`}
  >
    {query.isPending && <Skeleton className="h-48" role="status" aria-label="Preparing checkout" />}
    {query.isError && <Alert variant="destructive"><AlertDescription>
      {errorMessage(query.error, "Could not open checkout.")}
      <p>{paymentReviewGuidance}</p>
    </AlertDescription></Alert>}
    {formSubmitted && <p role="status" className="text-sm text-muted-foreground">{paymentReviewGuidance}</p>}
    {redirect && expired && <p role="status" className="text-sm text-muted-foreground">
      The checkout link expired. Return to the bill and verify the tender before starting another.
    </p>}
    {link && !query.isError && !formSubmitted && (expired
      ? <div className="grid justify-items-center gap-2">
        <p role="status" className="text-sm text-muted-foreground">The QR code expired.</p>
        <p className="text-sm text-muted-foreground">{paymentReviewGuidance}</p>
      </div>
      : <div className="grid justify-items-center gap-3 text-center">
        <div className="rounded-lg bg-white p-1">
          <QRCodeSVG value={link.url} size={208} marginSize={4} title={`eSewa checkout for ${money(amountPaisa)}`} />
        </div>
        <p className="text-sm text-muted-foreground">
          {useLocalAddress ? "This demo link opens on this device. Phone scanning requires a reachable checkout address." : "Scan with a phone camera to open checkout."}
        </p>
        <a className={buttonVariants({ variant: "outline", size: "sm" })}
          href={link.url} target="_blank" rel="noopener noreferrer">Open payment link</a>
      </div>)}
  </OperationDialog>;
}
