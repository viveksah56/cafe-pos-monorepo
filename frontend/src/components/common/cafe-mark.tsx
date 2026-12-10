import { Coffee } from "lucide-react";
import { cn } from "@/lib/utils";

export function CafeMark({ className }: { className?: string }) {
  return (
    <span className={cn("cafe-mark", className)} aria-hidden="true">
      <Coffee />
    </span>
  );
}
