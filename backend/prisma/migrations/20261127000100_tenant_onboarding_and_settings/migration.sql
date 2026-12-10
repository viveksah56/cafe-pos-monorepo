ALTER TABLE "public"."businesses"
  ADD COLUMN "tagline" text,
  ADD COLUMN "logo_url" text,
  ADD COLUMN "accent_color" text,
  ADD COLUMN "support_email" text,
  ADD COLUMN "support_phone" text,
  ADD COLUMN "website_url" text;

ALTER TABLE "public"."outlets"
  ADD COLUMN "currency" text NOT NULL DEFAULT 'NPR',
  ADD COLUMN "tax_enabled" boolean NOT NULL DEFAULT false,
  ADD COLUMN "tax_label" text NOT NULL DEFAULT 'VAT',
  ADD COLUMN "tax_rate_bps" integer NOT NULL DEFAULT 0,
  ADD COLUMN "tax_inclusive" boolean NOT NULL DEFAULT true,
  ADD COLUMN "tax_id" text,
  ADD COLUMN "receipt_header" text,
  ADD COLUMN "receipt_footer" text,
  ADD COLUMN "receipt_show_tax_id" boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT "outlets_tax_rate_bps_check" CHECK (("tax_rate_bps" >= 0 AND "tax_rate_bps" <= 10000));
