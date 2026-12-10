import type { ReactNode } from "react";
import { CafeMark } from "@/components/common/cafe-mark";
import ThemeToggle from "@/components/common/theme-toggle";
import { cn } from "@/lib/utils";

export function ExternalLayout({
  children,
  className,
  brand = "Cafe Pos",
  actions,
  showThemeToggle = false,
}: {
  children: ReactNode;
  className?: string;
  brand?: string;
  actions?: ReactNode;
  showThemeToggle?: boolean;
}) {
  return (
    <div className="min-h-svh bg-background">
      <main className={cn("external-layout min-h-svh max-w-lg content-start", className)}>
        <header className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
          <p className="external-brand">
            <CafeMark />
            <span className="wrap-break-word">{brand}</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {actions}
            {showThemeToggle && <ThemeToggle />}
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
