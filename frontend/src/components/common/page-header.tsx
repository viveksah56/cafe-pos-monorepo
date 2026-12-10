import type { ReactNode } from "react";

type PageHeaderProps = {
  kicker?: string;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
};

export function PageHeader({ kicker, title, subtitle, icon, badge, actions }: PageHeaderProps) {
  return (
    <div className="workspace-title-bar">
      <header>
        {icon && (
          <span className="page-title-icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          {kicker && (
            <p className="mb-0.5 break-words text-xs font-medium text-muted-foreground tabular-nums">
              {kicker}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1>{title}</h1>
            {badge}
          </div>
          {subtitle && (
            <p className="mt-1 max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
              {subtitle}
            </p>
          )}
        </div>
      </header>
      {actions && (
        <div className="flex min-w-0 flex-wrap items-center gap-2 @2xl:justify-end">
          {actions}
        </div>
      )}
    </div>
  );
}
