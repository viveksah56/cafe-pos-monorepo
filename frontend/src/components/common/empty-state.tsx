import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-48 flex-col items-center justify-center gap-2.5 px-6 py-10 text-center",
        className,
      )}
    >
      {icon && (
        <div
          className="grid size-11 place-items-center rounded-xl border border-border/70 bg-muted/60 text-muted-foreground [&>svg]:size-5"
          aria-hidden="true"
        >
          {icon}
        </div>
      )}
      <div className="grid max-w-sm gap-1">
        <h3 className="font-display text-base font-semibold text-foreground">{title}</h3>
        {description && <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}
