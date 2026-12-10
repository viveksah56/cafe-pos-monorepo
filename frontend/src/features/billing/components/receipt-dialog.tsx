import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { tenderLabel } from "@/features/billing/types/billing.types";
import { money } from "@/lib/money";
import { type Receipt } from "@/features/billing/types/receipt.types";

export function ReceiptDialog({ receipt, close }: { receipt: Receipt | null; close: () => void }) {
  return (
    <Dialog open={Boolean(receipt)} onOpenChange={(open) => { if (!open) close(); }}>
      {receipt && <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md" data-counter-receipt>
        <DialogHeader>
          <DialogTitle>{receipt.billSlug ? "Payment receipt" : "Cash receipt"}</DialogTitle>
          <DialogDescription>{receipt.outletName} · {receipt.businessDate} · Order {receipt.orderNumber}</DialogDescription>
        </DialogHeader>
        <p className="break-all font-mono text-xs text-muted-foreground">{receipt.number}</p>
        {receipt.refunded ? <p className="text-sm font-semibold text-destructive">Refunded</p>
          : !!receipt.refundedPaisa && <p className="text-sm font-semibold text-destructive">Partially refunded {money(receipt.refundedPaisa)}</p>}
        <ul className="grid gap-2 border-y py-3 text-sm">
          {receipt.items.map((item) => <li key={item.slug} className="flex justify-between gap-3">
            <div>
              <span>{item.quantity} × {item.name}</span>
              {[item.variant, ...item.modifierNames].filter(Boolean).length > 0 &&
                <p className="text-xs text-muted-foreground">{[item.variant, ...item.modifierNames].filter(Boolean).join(", ")}</p>}
            </div>
            <span className="shrink-0 tabular-nums">{money(item.quantity * item.unitPaisa)}</span>
          </li>)}
        </ul>
        <dl className="grid gap-1 text-sm tabular-nums">
          {!!(receipt.discountPaisa || receipt.chargePaisa) && <div className="flex justify-between gap-2"><dt>Subtotal</dt><dd>{money(receipt.subtotalPaisa ?? receipt.totalPaisa)}</dd></div>}
          {!!receipt.discountPaisa && <div className="flex justify-between gap-2"><dt>Discount</dt><dd>{money(-receipt.discountPaisa)}</dd></div>}
          {!!receipt.chargePaisa && <div className="flex justify-between gap-2"><dt>Service charge</dt><dd>{money(receipt.chargePaisa)}</dd></div>}
          <div className="flex justify-between gap-2 font-semibold"><dt>Total</dt><dd>{money(receipt.totalPaisa)}</dd></div>
          {receipt.billSlug
            ? receipt.tenders?.map((entry) => <div className="flex justify-between gap-2" key={entry.slug}><dt>{tenderLabel[entry.method]}</dt><dd>{money(entry.amountPaisa)}</dd></div>)
            : <div className="flex justify-between gap-2"><dt>Cash received</dt><dd>{money(receipt.tenderedPaisa)}</dd></div>}
          <div className="flex justify-between gap-2"><dt>Change</dt><dd>{money(receipt.changePaisa)}</dd></div>
        </dl>
        {!!receipt.refunds?.length && <ul className="grid gap-1 text-xs">
          {receipt.refunds.map((entry) => <li key={entry.slug}>Refund {money(entry.amountPaisa)} · {entry.reason}
            <p className="font-mono break-all text-muted-foreground">{entry.slug}</p>
          </li>)}
        </ul>}
        <p className="break-all text-xs text-muted-foreground">Local receipt · {receipt.slug}</p>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => window.print()}><Printer data-icon="inline-start" aria-hidden /> Print receipt</Button>
          <Button type="button" onClick={close}>Done</Button>
        </DialogFooter>
      </DialogContent>}
    </Dialog>
  );
}
