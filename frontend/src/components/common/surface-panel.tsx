import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SurfacePanelProps = {
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
};

export function SurfacePanel({ children, className, ...props }: SurfacePanelProps) {
  return (
    <section
      className={cn(
        "min-w-0 overflow-hidden rounded-xl border border-border/80 bg-card text-card-foreground shadow-xs",
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

type SurfacePanelHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  badge?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export function SurfacePanelHeader({
  title,
  description,
  badge,
  icon,
  actions,
  className,
}: SurfacePanelHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-b border-border/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
        {icon && (
          <span
            className="grid size-8 shrink-0 place-items-center rounded-lg border border-border/70 bg-muted/60 text-primary [&>svg]:size-4"
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-base font-semibold tracking-tight text-foreground sm:text-[1.0625rem]">
              {title}
            </h2>
            {badge}
          </div>
          {description && (
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {description}
            </p>
          )}
        </div>
      </div>
      {actions && (
        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
          {actions}
        </div>
      )}
    </div>
  );
}

export function SurfacePanelBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("p-4 sm:p-5", className)}>{children}</div>;
}
