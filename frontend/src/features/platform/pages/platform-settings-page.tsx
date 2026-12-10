import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Settings } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/data-display/status-badge";
import { OperationDialog, TextField } from "@/components/dialogs/operation-dialog";
import { ErrorState, LoadingSkeleton } from "@/components/feedback/state-views";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { platformSettingsService } from "@/features/platform/settings/api/settings.api";
import { errorMessage } from "@/lib/api";

export function PlatformSettingsPage() {
  const cache = useQueryClient();
  const [showFlag, setShowFlag] = useState(false);
  const [showSetting, setShowSetting] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const settings = useQuery({
    queryKey: ["platform", "settings"],
    queryFn: ({ signal }) => platformSettingsService.getSettings(signal),
  });
  const flags = useQuery({
    queryKey: ["platform", "feature-flags"],
    queryFn: ({ signal }) => platformSettingsService.listFeatureFlags(signal),
  });

  const saveFlag = useMutation({
    mutationFn: (input: { key: string; enabled: boolean; description?: string }) =>
      platformSettingsService.updateFeatureFlag(input),
    onSuccess: () => {
      setShowFlag(false);
      toast.success("Feature flag updated.");
      void cache.invalidateQueries({ queryKey: ["platform", "feature-flags"] });
    },
    onError: (e) => setErrMsg(errorMessage(e, "Could not update feature flag.")),
  });

  const saveSetting = useMutation({
    mutationFn: (input: { category: string; key: string; val: string }) =>
      platformSettingsService.updateSettingsCategory(input),
    onSuccess: () => {
      setShowSetting(false);
      toast.success("Platform setting saved.");
      void cache.invalidateQueries({ queryKey: ["platform", "settings"] });
    },
    onError: (e) => setErrMsg(errorMessage(e, "Could not save setting.")),
  });

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <PageHeader
          kicker="Platform Configuration"
          title="Settings & Feature Flags"
          subtitle="Manage audited platform settings and controlled rollout feature flags."
          icon={<Settings className="size-5" />}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => { setErrMsg(""); setShowSetting(true); }}>
                <Plus className="mr-1.5 size-4" /> Set config
              </Button>
              <Button onClick={() => { setErrMsg(""); setShowFlag(true); }}>
                <Plus className="mr-1.5 size-4" /> Add feature flag
              </Button>
            </div>
          }
        />

        <Tabs defaultValue="flags" className="flex-col">
          <TabsList className="w-fit">
            <TabsTrigger value="flags">Feature flags</TabsTrigger>
            <TabsTrigger value="settings">Platform settings</TabsTrigger>
          </TabsList>

          <TabsContent value="flags" className="grid gap-3 pt-2">
            {flags.isError && <ErrorState message={errorMessage(flags.error, "Could not load feature flags.")} />}
            {flags.isPending ? <LoadingSkeleton rows={2} /> : (
              (flags.data ?? []).map((f) => (
                <Card key={f.key}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold">{f.key}</span>
                        <StatusBadge tone={f.enabled ? "success" : "neutral"} label={f.enabled ? "enabled" : "disabled"} />
                      </div>
                      <p className="text-xs text-muted-foreground">{f.description || "Global rollout flag"}</p>
                    </div>
                    <Button size="sm" variant="outline" disabled={saveFlag.isPending} onClick={() => saveFlag.mutate({ key: f.key, enabled: !f.enabled })}>
                      {f.enabled ? "Disable" : "Enable"}
                    </Button>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="settings" className="grid gap-3 pt-2">
            {settings.isError && <ErrorState message={errorMessage(settings.error, "Could not load settings.")} />}
            {settings.isPending ? <LoadingSkeleton rows={2} /> : (
              (settings.data ?? []).map((s) => (
                <Card key={s.key}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
                    <div>
                      <span className="font-mono text-sm font-semibold">{s.key}</span>
                      <p className="text-xs text-muted-foreground">Category: {s.category} · Value: {JSON.stringify(s.value)}</p>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>

        {showFlag && (
          <OperationDialog
            title="Create or update feature flag"
            description="Feature flags control optional rollout without bypassing RBAC or SAAS-002 entitlements."
            open
            pending={saveFlag.isPending}
            confirm="Save flag"
            error={errMsg}
            onOpenChange={(open) => { if (!open) setShowFlag(false); }}
            submit={(form) => {
              saveFlag.mutate({
                key: String(form.get("key") ?? "").trim(),
                enabled: true,
                description: String(form.get("description") ?? "").trim(),
              });
            }}
          >
            <TextField name="key" label="Flag key (e.g. offline-sync-v2)" required />
            <TextField name="description" label="Description" />
          </OperationDialog>
        )}

        {showSetting && (
          <OperationDialog
            title="Update platform setting"
            description="Persist an audited platform configuration key."
            open
            pending={saveSetting.isPending}
            confirm="Save setting"
            error={errMsg}
            onOpenChange={(open) => { if (!open) setShowSetting(false); }}
            submit={(form) => {
              saveSetting.mutate({
                category: String(form.get("category") ?? "general").trim(),
                key: String(form.get("key") ?? "").trim(),
                val: String(form.get("val") ?? "").trim(),
              });
            }}
          >
            <TextField name="category" label="Category (e.g. general, registration)" defaultValue="general" required />
            <TextField name="key" label="Setting key (e.g. support_email)" required />
            <TextField name="val" label="Value" required />
          </OperationDialog>
        )}
      </div>
    </div>
  );
}
