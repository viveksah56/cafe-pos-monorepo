import { useState,type FormEvent } from "react";
import { Building2 } from "lucide-react";
import { toast } from "sonner";
import { Alert,AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field,FieldGroup,FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { Session } from "@/features/auth/types/session.types";
import { errorMessage } from "@/lib/api";
import { useBusiness,useUpdateBusiness } from "@/features/tenants/hooks/use-business";

export function BusinessBrandingPanel({ session }: { session: Session }) {
  const business = useBusiness(session);
  const updateBusiness = useUpdateBusiness(session);
  const canManage = session.permissions.includes("outlet.settings.manage");
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [accentColor, setAccentColor] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [supportPhone, setSupportPhone] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  function startEdit() {
    if (!business.data) return;
    setName(business.data.name);
    setTagline(business.data.tagline ?? "");
    setAccentColor(business.data.accentColor ?? "");
    setLogoUrl(business.data.logoUrl ?? "");
    setSupportEmail(business.data.supportEmail ?? "");
    setSupportPhone(business.data.supportPhone ?? "");
    setWebsiteUrl(business.data.websiteUrl ?? "");
    setError(null);
    setEditing(true);
  }

  async function saveBranding(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await updateBusiness.mutateAsync({
        name: name.trim(),
        tagline: tagline.trim() || null,
        accentColor: accentColor.trim() || null,
        logoUrl: logoUrl.trim() || null,
        supportEmail: supportEmail.trim() || null,
        supportPhone: supportPhone.trim() || null,
        websiteUrl: websiteUrl.trim() || null,
      });
      setEditing(false);
      toast.success("Business branding updated.");
    } catch (err) {
      setError(errorMessage(err, "Could not update business branding."));
    }
  }

  if (business.isPending || !business.data) return null;
  const data = business.data;

  return (
    <section className="surface-panel p-5" aria-labelledby="business-branding-heading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted/40"
            style={data.accentColor ? { borderColor: data.accentColor, color: data.accentColor } : undefined}
          >
            <Building2 className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="business-branding-heading" className="text-lg font-semibold">{data.name}</h2>
            <p className="text-sm text-muted-foreground">
              {data.tagline || "Configure your business name, brand color, logo, and support contacts."}
            </p>
            {(data.supportEmail || data.supportPhone || data.websiteUrl) && (
              <p className="mt-1 text-xs text-muted-foreground">
                {[data.supportEmail, data.supportPhone, data.websiteUrl].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
        </div>
        {canManage && !editing && (
          <Button type="button" variant="outline" size="sm" onClick={startEdit}>
            Edit branding
          </Button>
        )}
      </div>

      {editing && (
        <form onSubmit={(e) => void saveBranding(e)} className="mt-4 border-t pt-4">
          <FieldGroup>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="biz-name">Business name</FieldLabel>
                <Input id="biz-name" value={name} onChange={(e) => setName(e.target.value)} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="biz-tagline">Tagline</FieldLabel>
                <Input id="biz-tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Specialty coffee & bakery" />
              </Field>
              <Field>
                <FieldLabel htmlFor="biz-color">Accent color (hex)</FieldLabel>
                <Input id="biz-color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} placeholder="#6B4226" />
              </Field>
              <Field>
                <FieldLabel htmlFor="biz-logo">Logo URL</FieldLabel>
                <Input id="biz-logo" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://example.com/logo.png" />
              </Field>
              <Field>
                <FieldLabel htmlFor="biz-email">Support email</FieldLabel>
                <Input id="biz-email" type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} placeholder="hello@yourcafe.com" />
              </Field>
              <Field>
                <FieldLabel htmlFor="biz-phone">Support phone</FieldLabel>
                <Input id="biz-phone" value={supportPhone} onChange={(e) => setSupportPhone(e.target.value)} placeholder="+977-1-5550100" />
              </Field>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="biz-web">Website URL</FieldLabel>
                <Input id="biz-web" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://yourcafe.com" />
              </Field>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditing(false)} disabled={updateBusiness.isPending}>Cancel</Button>
              <Button type="submit" disabled={updateBusiness.isPending}>
                {updateBusiness.isPending && <Spinner data-icon="inline-start" aria-hidden="true" />}
                Save branding
              </Button>
            </div>
          </FieldGroup>
        </form>
      )}
    </section>
  );
}
