import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { AlertTriangle, CheckCircle2, Clock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { money } from "@/lib/money";

export type DynamicQrCheckoutState = {
  providerLabel: string;
  amountPaisa: number;
  qrPayload: string;
  expiresAt?: string;
  status: "pending" | "confirmed" | "failed" | "requires_review";
  reference?: string;
};

export function DynamicQrDialog({
  open,
  onOpenChange,
  checkout,
  verifying,
  onVerify,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  checkout: DynamicQrCheckoutState | null;
  verifying?: boolean;
  onVerify: () => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!open || !checkout?.expiresAt || checkout.status !== "pending") {
      setSecondsLeft(null);
      return;
    }
    const target = Date.parse(checkout.expiresAt);
    if (Number.isNaN(target)) return;

    const update = () => {
      const remaining = Math.max(0, Math.floor((target - Date.now()) / 1000));
      setSecondsLeft(remaining);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [open, checkout?.expiresAt, checkout?.status]);

  if (!checkout) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">{checkout.providerLabel} Dynamic QR</DialogTitle>
          <DialogDescription>
            Scan to pay {money(checkout.amountPaisa)}. Payment is confirmed only after backend verification.
          </DialogDescription>
        </DialogHeader>

        <div className="grid justify-items-center gap-4 py-2">
          <div className="rounded-xl border bg-white p-3">
            <QRCodeSVG value={checkout.qrPayload} size={208} includeMargin />
          </div>

          <div className="text-center">
            <p className="font-mono text-2xl font-bold tabular-nums">{money(checkout.amountPaisa)}</p>
            {checkout.reference && (
              <p className="mt-1 font-mono text-xs text-muted-foreground">Ref: {checkout.reference}</p>
            )}
          </div>

          {checkout.status === "pending" && secondsLeft !== null && (
            <p className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
              <Clock className="size-3.5" aria-hidden="true" />
              {secondsLeft > 0
                ? `QR expires in ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`
                : "QR window elapsed — verify status before retrying"}
            </p>
          )}

          {checkout.status === "confirmed" && (
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-success">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Payment verified by backend
            </p>
          )}

          {checkout.status === "requires_review" && (
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-warning">
              <AlertTriangle className="size-4" aria-hidden="true" />
              Payment under review — do not generate a duplicate QR
            </p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {checkout.status === "pending" && (
            <Button type="button" disabled={verifying} onClick={onVerify}>
              <RefreshCw className={`mr-1.5 size-3.5 ${verifying ? "animate-spin" : ""}`} aria-hidden="true" />
              Verify payment
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
