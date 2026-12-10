import { useEffect } from "react";
import { Navigate,Outlet,useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/features/auth/hooks/use-session";
import { useAuthStore } from "@/features/auth/state/auth.store";
import { ROUTES } from "@/app/router/routes";

export function GateLoadingScreen() {
  return (
    <main className="gate" aria-label="Loading workspace">
      <div className="flex w-full max-w-sm flex-col gap-3">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-24 w-full" />
      </div>
    </main>
  );
}

export function SessionConnectionError({ retry }: { retry: () => void }) {
  return (
    <main className="gate">
      <h1 className="display-title" role="alert">
        Could not connect to Cafe Pos
      </h1>
      <Button type="button" onClick={retry}>
        Retry
      </Button>
    </main>
  );
}

export function ProtectedRoute() {
  const session = useSession();
  const { pathname, search } = useLocation();
  const setSession = useAuthStore((s) => s.setSession);

  useEffect(() => {
    setSession(session.data ?? null);
  }, [session.data, setSession]);

  if (session.isPending) return <GateLoadingScreen />;
  if (session.isError) return <SessionConnectionError retry={() => void session.refetch()} />;
  if (!session.data) {
    return <Navigate to={ROUTES.SIGN_IN} replace state={{ from: pathname, returnSearch: search }} />;
  }

  return <Outlet context={session.data} />;
}
