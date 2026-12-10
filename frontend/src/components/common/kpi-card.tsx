import { memo, type ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type KpiTone = "default" | "primary" | "warning" | "danger" | "info";

type KpiCardProps = {
  label: string;
  value: string | number;
  icon?: ReactNode;
  tone?: KpiTone;
  valueClassName?: string;
  footer?: ReactNode;
  children?: ReactNode;
};

const toneIconClasses: Record<KpiTone, string> = {
  default: "bg-accent text-primary border-primary/15",
  primary: "bg-primary/15 text-primary border-primary/25",
  warning: "bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border-[var(--status-warning-border)]",
  danger: "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-[var(--status-danger-border)]",
  info: "bg-[var(--status-info-bg)] text-[var(--status-info-fg)] border-[var(--status-info-border)]",
};

export const KpiCard = memo(function KpiCard({
  label,
  value,
  icon,
  tone = "default",
  valueClassName,
  footer,
  children,
}: KpiCardProps) {
  return (
    <Card size="sm" className="desk-metric justify-between border-border/80 shadow-xs transition-colors hover:border-border">
      <CardHeader className="flex flex-row items-center justify-between gap-3 pb-1">
        <CardTitle className="text-xs font-medium tracking-wide text-muted-foreground">
          {label}
        </CardTitle>
        {icon && (
          <span
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-lg border [&>svg]:size-4",
              toneIconClasses[tone],
            )}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </CardHeader>
      <CardContent className="grid gap-1.5">
        <p
          className={cn(
            "wrap-break-word font-display text-2xl font-semibold tracking-[-0.035em] tabular-nums @3xl:text-[1.75rem]",
            valueClassName,
          )}
        >
          {value}
        </p>
        {children}
        {footer && <div className="text-xs leading-relaxed text-muted-foreground">{footer}</div>}
      </CardContent>
    </Card>
  );
});
