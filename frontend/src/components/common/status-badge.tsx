import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

const toneStyles: Record<StatusTone, { pill: string; dot: string }> = {
  success: {
    pill: "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)]",
    dot: "bg-[var(--status-success-fg)]",
  },
  warning: {
    pill: "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]",
    dot: "bg-[var(--status-warning-fg)]",
  },
  danger: {
    pill: "border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]",
    dot: "bg-[var(--status-danger-fg)]",
  },
  info: {
    pill: "border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-[var(--status-info-fg)]",
    dot: "bg-[var(--status-info-fg)]",
  },
  neutral: {
    pill: "border-border bg-muted/60 text-muted-foreground",
    dot: "bg-muted-foreground",
  },
};

export function StatusBadge({
  tone = "neutral",
  dot = false,
  children,
  className,
}: {
  tone?: StatusTone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const style = toneStyles[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 whitespace-nowrap",
        style.pill,
        className,
      )}
    >
      {dot && <span className={cn("size-1.5 shrink-0 rounded-full", style.dot)} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}
