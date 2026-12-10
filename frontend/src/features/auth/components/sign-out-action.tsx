import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { ActionModal } from "@/components/dialogs/action-modal";
import { useSignOut } from "@/features/auth/hooks/use-session";
import { type Session } from "@/features/auth/types/session.types";

export function SignOutAction({ session }: { session: Session }) {
  const signOut = useSignOut(session);

  return (
    <ActionModal
      title="Sign out of Cafe Pos?"
      description="You’ll need to sign in again to open your workspace."
      icon={LogOut}
      confirmLabel="Sign out"
      pendingLabel="Signing out…"
      cancelLabel="Stay signed in"
      errorMessage="Could not sign out. Try again."
      destructive
      onConfirmAction={async () => {
        await signOut.mutateAsync();
        toast.add({ title: "Signed out", type: "success" });
      }}
      trigger={
        <Button type="button" variant="outline" className="h-10">
          <LogOut data-icon="inline-start" aria-hidden="true" /> Sign out
        </Button>
      }
    />
  );
}
