import { lazy, Suspense } from "react";
import { Store } from "lucide-react";
import { Link, useMatch } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import type { Session } from "@/features/auth/types/session.types";
import { useOutlets } from "@/features/outlets/hooks/use-outlets";
import { useServiceReadiness } from "@/features/system/hooks/use-service-readiness";
import ThemeToggle from "@/components/common/theme-toggle";

const SignOutAction = lazy(async () => ({
  default: (await import("@/features/auth/components/sign-out-action")).SignOutAction,
}));

export type WorkspaceContext = {
  session: Session;
  serviceStatus: string;
};

export function useServiceStatusLabel() {
  const readiness = useServiceReadiness();
  const label = readiness.isPending ? "Connecting" : readiness.isSuccess ? "Online" : "Offline";
  return { readiness, label };
}

export function WorkspaceTopBar({
  session,
  serviceStatus,
}: {
  session: Session;
  serviceStatus: string;
}) {
  const offline = serviceStatus === "Offline";
  const role = session.roleSlug.replace(/^role-/, "").replace(/-/g, " ");
  const initials = session.displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const outletMatch = useMatch("/outlets/:outletSlug/*");
  const outletSlug = outletMatch?.params.outletSlug;
  const outlets = useOutlets(session);
  const activeOutlet = outletSlug
    ? outlets.data?.pages.flatMap((page) => page.data).find((o) => o.slug === outletSlug)
    : undefined;

  return (
    <header className="workspace-header">
      <div className="account-bar">
        <SidebarTrigger className="size-9 shrink-0 rounded-lg" aria-label="Toggle navigation" />
        <div className="workspace-account">
          <Avatar className="hidden size-8 border border-border/70 sm:flex" aria-hidden="true">
            <AvatarFallback className="bg-accent text-xs font-semibold text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="workspace-account-name">{session.displayName}</p>
            <p className="workspace-account-role">{role}</p>
          </div>
        </div>
        {activeOutlet && (
          <Link
            to={`/outlets/${activeOutlet.slug}`}
            className="hidden items-center gap-1.5 rounded-lg border border-border/70 bg-muted/50 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent md:inline-flex"
          >
            <Store className="size-3.5 text-primary" aria-hidden="true" />
            <span className="max-w-36 truncate">{activeOutlet.name}</span>
          </Link>
        )}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <Badge
          variant={offline ? "destructive" : "secondary"}
          className={cn(
            "h-8 gap-1.5 rounded-lg border border-border/60 px-2.5 font-medium",
            !offline && "hidden sm:inline-flex",
          )}
          role="status"
        >
          <span
            className={cn(
              "size-1.5 rounded-full",
              offline ? "bg-destructive" : serviceStatus === "Online" ? "bg-success" : "bg-warning",
            )}
            aria-hidden="true"
          />
          {serviceStatus}
        </Badge>
        <ThemeToggle />
        <Suspense fallback={<Skeleton className="h-9 w-24 rounded-lg" />}>
          <SignOutAction session={session} />
        </Suspense>
      </div>
    </header>
  );
}
