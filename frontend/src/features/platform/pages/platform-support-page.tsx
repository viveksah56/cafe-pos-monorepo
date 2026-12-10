import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LifeBuoy, Megaphone, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/data-display/status-badge";
import { OperationDialog, TextField } from "@/components/dialogs/operation-dialog";
import { EmptyState, ErrorState, LoadingSkeleton } from "@/components/feedback/state-views";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { platformSupportService } from "@/features/platform/support/api/support.api";
import { errorMessage } from "@/lib/api";

export function PlatformSupportPage() {
  const cache = useQueryClient();
  const [showTicket, setShowTicket] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const tickets = useQuery({
    queryKey: ["platform", "support-tickets"],
    queryFn: ({ signal }) => platformSupportService.listTickets(signal),
  });
  const announcements = useQuery({
    queryKey: ["platform", "announcements"],
    queryFn: ({ signal }) => platformSupportService.listAnnouncements(signal),
  });

  const createTicket = useMutation({
    mutationFn: (body: { businessSlug: string; subject: string; message: string }) =>
      platformSupportService.createTicket(body),
    onSuccess: () => {
      setShowTicket(false);
      toast.success("Support ticket created.");
      void cache.invalidateQueries({ queryKey: ["platform", "support-tickets"] });
    },
    onError: (e) => setErrMsg(errorMessage(e, "Could not create ticket.")),
  });

  const updateTicket = useMutation({
    mutationFn: ({ slug, status }: { slug: string; status: string }) =>
      platformSupportService.updateTicketStatus(slug, status),
    onSuccess: () => {
      toast.success("Ticket status updated.");
      void cache.invalidateQueries({ queryKey: ["platform", "support-tickets"] });
    },
  });

  const createAnnouncement = useMutation({
    mutationFn: (body: { title: string; body: string }) =>
      platformSupportService.createAnnouncement(body),
    onSuccess: () => {
      setShowAnnouncement(false);
      toast.success("Announcement draft created.");
      void cache.invalidateQueries({ queryKey: ["platform", "announcements"] });
    },
    onError: (e) => setErrMsg(errorMessage(e, "Could not create announcement.")),
  });

  const publishAnnouncement = useMutation({
    mutationFn: (slug: string) => platformSupportService.publishAnnouncement(slug),
    onSuccess: () => {
      toast.success("Announcement published.");
      void cache.invalidateQueries({ queryKey: ["platform", "announcements"] });
    },
  });

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <PageHeader
          kicker="Customer Support"
          title="Support Tickets & Announcements"
          subtitle="Track tenant support escalations and publish platform-wide maintenance or release notices."
          icon={<LifeBuoy className="size-5" />}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => { setErrMsg(""); setShowAnnouncement(true); }}>
                <Megaphone className="mr-1.5 size-4" /> New announcement
              </Button>
              <Button onClick={() => { setErrMsg(""); setShowTicket(true); }}>
                <Plus className="mr-1.5 size-4" /> New ticket
              </Button>
            </div>
          }
        />

        <Tabs defaultValue="tickets" className="flex-col">
          <TabsList className="w-fit">
            <TabsTrigger value="tickets">Support tickets</TabsTrigger>
            <TabsTrigger value="announcements">Announcements</TabsTrigger>
          </TabsList>

          <TabsContent value="tickets" className="grid gap-3 pt-2">
            {tickets.isError && <ErrorState message={errorMessage(tickets.error, "Could not load tickets.")} />}
            {tickets.isPending ? <LoadingSkeleton rows={3} /> : (tickets.data ?? []).length === 0 ? (
              <EmptyState title="No support tickets" description="Open tickets created by administrators or tenants appear here." />
            ) : (
              tickets.data!.map((t) => (
                <Card key={t.slug}>
                  <CardContent className="flex flex-wrap items-start justify-between gap-4 pt-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{t.subject}</span>
                        <StatusBadge tone={t.status === "resolved" || t.status === "closed" ? "success" : "warning"} label={t.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">{t.businessName} · {t.category} · Priority: {t.priority}</p>
                      {t.messages[0] && <p className="text-xs">{t.messages[0].body}</p>}
                    </div>
                    {t.status !== "resolved" && t.status !== "closed" && (
                      <Button size="sm" variant="outline" disabled={updateTicket.isPending} onClick={() => updateTicket.mutate({ slug: t.slug, status: "resolved" })}>
                        Mark resolved
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="announcements" className="grid gap-3 pt-2">
            {announcements.isError && <ErrorState message={errorMessage(announcements.error, "Could not load announcements.")} />}
            {announcements.isPending ? <LoadingSkeleton rows={3} /> : (announcements.data ?? []).length === 0 ? (
              <EmptyState title="No announcements" description="Create and publish platform notices for tenants." />
            ) : (
              announcements.data!.map((a) => (
                <Card key={a.slug}>
                  <CardContent className="flex flex-wrap items-start justify-between gap-4 pt-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{a.title}</span>
                        <StatusBadge tone={a.status === "published" ? "success" : "neutral"} label={a.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">{a.body}</p>
                    </div>
                    {a.status !== "published" && (
                      <Button size="sm" disabled={publishAnnouncement.isPending} onClick={() => publishAnnouncement.mutate(a.slug)}>
                        Publish
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>

        {showTicket && (
          <OperationDialog
            title="Create support ticket"
            description="Open a tracked support ticket for a registered business."
            open
            pending={createTicket.isPending}
            confirm="Create ticket"
            error={errMsg}
            onOpenChange={(open) => { if (!open) setShowTicket(false); }}
            submit={(form) => {
              createTicket.mutate({
                businessSlug: String(form.get("businessSlug") ?? "").trim(),
                subject: String(form.get("subject") ?? "").trim(),
                message: String(form.get("message") ?? "").trim(),
              });
            }}
          >
            <TextField name="businessSlug" label="Business slug" defaultValue="business-web-cafe" required />
            <TextField name="subject" label="Subject" required />
            <TextField name="message" label="Initial details" required />
          </OperationDialog>
        )}

        {showAnnouncement && (
          <OperationDialog
            title="Create platform announcement"
            description="Draft a maintenance or feature notice before publishing."
            open
            pending={createAnnouncement.isPending}
            confirm="Save draft"
            error={errMsg}
            onOpenChange={(open) => { if (!open) setShowAnnouncement(false); }}
            submit={(form) => {
              createAnnouncement.mutate({
                title: String(form.get("title") ?? "").trim(),
                body: String(form.get("body") ?? "").trim(),
              });
            }}
          >
            <TextField name="title" label="Title" required />
            <TextField name="body" label="Announcement message" required />
          </OperationDialog>
        )}
      </div>
    </div>
  );
}
