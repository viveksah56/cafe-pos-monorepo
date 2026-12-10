import { AlertCircle, CheckCircle2, Clock, Info, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

const TONE_CLASSES: Record<StatusTone, string> = {
  success: "border-status-success-border bg-status-success-bg text-status-success-fg",
  warning: "border-status-warning-border bg-status-warning-bg text-status-warning-fg",
  danger: "border-status-danger-border bg-status-danger-bg text-status-danger-fg",
  info: "border-status-info-border bg-status-info-bg text-status-info-fg",
  neutral: "border-border bg-muted/50 text-muted-foreground",
};

const TONE_ICON = {
  success: CheckCircle2,
  warning: Clock,
  danger: AlertCircle,
  info: Info,
  neutral: ShieldAlert,
} as const;

export function StatusBadge({
  tone = "neutral",
  label,
  showIcon = true,
  className,
}: {
  tone?: StatusTone;
  label: string;
  showIcon?: boolean;
  className?: string;
}) {
  const Icon = TONE_ICON[tone];
  return (
    <Badge
      variant="outline"
      className={cn("inline-flex items-center gap-1 capitalize", TONE_CLASSES[tone], className)}
    >
      {showIcon && <Icon className="size-3 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </Badge>
  );
}
