ALTER TABLE public.billing_tenders
  ADD COLUMN payment_currency text,
  ADD COLUMN checkout_reference text,
  ADD COLUMN checkout_started_at timestamptz(6),
  ADD COLUMN review_reason text,
  ADD COLUMN last_verified_at timestamptz(6),
  ADD COLUMN recovery_version integer NOT NULL DEFAULT 1,
  ADD COLUMN merchant_scope text,
  ADD COLUMN verified_reference text;

-- Existing gateway amounts were restricted to NPR. Preserve the original provider
-- identifier on pending Khalti attempts. Historical completed rows retain reference.
UPDATE public.billing_tenders
SET payment_currency = 'NPR',
    checkout_reference = CASE WHEN method = 'khalti' AND status = 'pending' THEN reference END,
    checkout_state = CASE
      WHEN status = 'pending' AND method = 'esewa' AND checkout_state IS NULL THEN 'ready'
      WHEN status = 'pending' AND checkout_state = 'initiating' THEN 'review'
      ELSE checkout_state
    END,
    checkout_expires_at = CASE
      WHEN status = 'pending' AND method = 'esewa' AND checkout_expires_at IS NULL THEN now() + interval '10 minutes'
      ELSE checkout_expires_at
    END,
    review_reason = CASE
      WHEN status = 'pending' AND checkout_state = 'initiating' THEN 'INITIATION_INTERRUPTED'
      WHEN status = 'pending' AND checkout_state = 'review' THEN 'INITIATION_UNKNOWN'
    END
WHERE method IN ('khalti', 'esewa');

CREATE INDEX billing_tenders_review_queue ON public.billing_tenders(outlet_slug, status, method, slug);
CREATE UNIQUE INDEX billing_tenders_merchant_reference ON public.billing_tenders(merchant_scope, verified_reference);
CREATE INDEX audit_logs_payment_history ON public.audit_logs(outlet_slug, target_kind, target_slug, created_at);
