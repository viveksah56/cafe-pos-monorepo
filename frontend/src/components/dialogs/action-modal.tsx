import { useState, useTransition, type ReactElement, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AlertCircle } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

type ActionModalProps = {
  trigger: ReactElement;
  title: string;
  description: string;
  icon: LucideIcon;
  action?: ReactNode;
  confirmLabel?: string;
  pendingLabel?: string;
  cancelLabel?: string;
  errorMessage?: string;
  destructive?: boolean;
  onConfirmAction?: () => void | Promise<void>;
};

export function ActionModal({
  trigger,
  title,
  description,
  icon: Icon,
  action,
  confirmLabel = "Confirm",
  pendingLabel = "Working",
  cancelLabel = "Cancel",
  errorMessage = "Something went wrong. Try again.",
  destructive = false,
  onConfirmAction,
}: ActionModalProps) {
  const [open, setOpen] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleOpenChange(nextOpen: boolean) {
    if (isPending) return;
    setOpen(nextOpen);
    if (!nextOpen) setHasError(false);
  }

  function handleConfirm() {
    if (!onConfirmAction || isPending) return;
    setHasError(false);
    startTransition(async () => {
      try {
        await onConfirmAction();
        setOpen(false);
      } catch {
        setHasError(true);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <span className={cn(
            "mb-2 grid size-10 place-items-center rounded-lg",
            destructive ? "bg-destructive/10 text-destructive" : "bg-sidebar-accent text-sidebar-accent-foreground",
          )}>
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {hasError && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>{errorMessage}</p>
          </div>
        )}
        <DialogFooter>
          {onConfirmAction ? (
            <>
              <DialogClose render={<Button type="button" variant="outline" className="h-10 w-full sm:w-auto" />}>
                {cancelLabel}
              </DialogClose>
              <Button
                type="button"
                variant={destructive ? "destructive" : "default"}
                className="h-10 w-full sm:w-auto"
                disabled={isPending}
                onClick={handleConfirm}
              >
                {isPending ? <Spinner data-icon="inline-start" aria-hidden="true" /> : null}
                {isPending ? pendingLabel : confirmLabel}
              </Button>
            </>
          ) : action}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
