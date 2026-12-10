import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const columnClasses = {
  2: "grid-cols-1 @sm:grid-cols-2",
  3: "grid-cols-1 @sm:grid-cols-2 @3xl:grid-cols-3",
  4: "grid-cols-1 @sm:grid-cols-2 @4xl:grid-cols-4",
} as const;

export function StatStrip({
  columns = 4,
  children,
  className,
  "aria-label": ariaLabel,
}: {
  columns?: 2 | 3 | 4;
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <div
      aria-label={ariaLabel}
      className={cn("grid min-w-0 gap-3.5 sm:gap-4", columnClasses[columns], className)}
    >
      {children}
    </div>
  );
}
