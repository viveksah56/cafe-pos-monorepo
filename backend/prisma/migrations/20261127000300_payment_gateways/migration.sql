CREATE TABLE public.outlet_payment_gateways (
    slug text NOT NULL,
    outlet_slug text NOT NULL,
    provider text NOT NULL,
    mode text DEFAULT 'sandbox'::text NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    merchant_id text NOT NULL,
    secret_key text NOT NULL,
    config jsonb DEFAULT '{}'::jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT outlet_payment_gateways_pkey PRIMARY KEY (slug),
    CONSTRAINT outlet_payment_gateways_outlet_provider_key UNIQUE (outlet_slug, provider),
    CONSTRAINT outlet_payment_gateways_provider_check CHECK ((provider = ANY (ARRAY['esewa'::text, 'khalti'::text, 'fonepay'::text, 'stripe'::text]))),
    CONSTRAINT outlet_payment_gateways_mode_check CHECK ((mode = ANY (ARRAY['sandbox'::text, 'live'::text]))),
    CONSTRAINT outlet_payment_gateways_outlet_fkey FOREIGN KEY (outlet_slug) REFERENCES public.outlets(slug) ON DELETE NO ACTION ON UPDATE NO ACTION
);

ALTER TABLE public.billing_tenders
  DROP CONSTRAINT IF EXISTS billing_tenders_method_check,
  DROP CONSTRAINT IF EXISTS billing_tenders_check1,
  ADD CONSTRAINT billing_tenders_method_check CHECK ((method = ANY (ARRAY['cash'::text, 'card_terminal'::text, 'bank_transfer'::text, 'esewa'::text, 'khalti'::text, 'fonepay'::text, 'stripe'::text]))),
  ADD CONSTRAINT billing_tenders_gateway_profile_check CHECK (((method = ANY (ARRAY['esewa'::text, 'khalti'::text, 'fonepay'::text, 'stripe'::text])) = (provider_profile IS NOT NULL)));

ALTER TABLE public.billing_refunds
  DROP CONSTRAINT IF EXISTS billing_refunds_method_check,
  ADD CONSTRAINT billing_refunds_method_check CHECK ((method = ANY (ARRAY['cash'::text, 'card_terminal'::text, 'bank_transfer'::text, 'esewa'::text, 'khalti'::text, 'fonepay'::text, 'stripe'::text])));

ALTER TABLE public.billing_settlements
  DROP CONSTRAINT IF EXISTS billing_settlements_method_check,
  ADD CONSTRAINT billing_settlements_method_check CHECK ((method = ANY (ARRAY['card_terminal'::text, 'bank_transfer'::text, 'esewa'::text, 'khalti'::text, 'fonepay'::text, 'stripe'::text])));
