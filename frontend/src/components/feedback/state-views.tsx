import { AlertCircle, Inbox, ShieldOff, WifiOff } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingSkeleton({
  rows = 3,
  label = "Loading content",
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <div className="grid gap-3" role="status" aria-label={label}>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-lg" />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="border-dashed border-border/80">
      <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
        <Inbox className="size-8 text-muted-foreground/70" aria-hidden="true" />
        <p className="text-sm font-medium">{title}</p>
        {description && <p className="max-w-md text-xs text-muted-foreground">{description}</p>}
        {action && <div className="pt-2">{action}</div>}
      </CardContent>
    </Card>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Alert variant="destructive" role="alert">
      <AlertCircle className="size-4" aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
        <span>{message}</span>
        {onRetry && (
          <Button size="sm" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}

export function OfflineBanner({ queuedCount = 0 }: { queuedCount?: number }) {
  return (
    <Alert className="border-status-warning-border bg-status-warning-bg text-status-warning-fg">
      <WifiOff className="size-4" aria-hidden="true" />
      <AlertTitle>Offline mode active</AlertTitle>
      <AlertDescription>
        Network connection unavailable.{" "}
        {queuedCount > 0 ? `${queuedCount} queued order(s) waiting to sync.` : "Drafts will sync when reconnected."}
      </AlertDescription>
    </Alert>
  );
}

export function PermissionDenied({
  message = "Your current role does not have permission to access this view.",
}: {
  message?: string;
}) {
  return (
    <Card className="border-status-danger-border">
      <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
        <ShieldOff className="size-8 text-status-danger-fg" aria-hidden="true" />
        <p className="text-sm font-semibold">Access restricted</p>
        <p className="max-w-md text-xs text-muted-foreground">{message}</p>
      </CardContent>
    </Card>
  );
}
