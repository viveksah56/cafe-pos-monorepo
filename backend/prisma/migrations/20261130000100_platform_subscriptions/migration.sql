-- CreateTable
CREATE TABLE "business_subscriptions" (
    "slug" TEXT NOT NULL,
    "business_slug" TEXT NOT NULL,
    "price_slug" TEXT NOT NULL,
    "next_price_slug" TEXT,
    "status" TEXT NOT NULL,
    "suspended_from" TEXT,
    "trial_used_at" TIMESTAMPTZ(6),
    "trial_ends_at" TIMESTAMPTZ(6),
    "period_start" TIMESTAMPTZ(6),
    "period_end" TIMESTAMPTZ(6),
    "grace_ends_at" TIMESTAMPTZ(6),
    "anchor_day" INTEGER,
    "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "business_subscriptions_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "subscription_events" (
    "slug" TEXT NOT NULL,
    "subscription_slug" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "previous_status" TEXT,
    "new_status" TEXT NOT NULL,
    "actor_slug" TEXT,
    "request_ref" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_events_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "subscription_invoices" (
    "slug" TEXT NOT NULL,
    "business_slug" TEXT NOT NULL,
    "subscription_slug" TEXT NOT NULL,
    "price_slug" TEXT NOT NULL,
    "invoice_number" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NPR',
    "subtotal_minor" INTEGER NOT NULL,
    "tax_minor" INTEGER NOT NULL,
    "total_minor" INTEGER NOT NULL,
    "tax_basis_points" INTEGER NOT NULL,
    "policy_reference" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "period_start" TIMESTAMPTZ(6),
    "due_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paid_at" TIMESTAMPTZ(6),
    "receipt_number" TEXT,

    CONSTRAINT "subscription_invoices_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "subscription_payments" (
    "slug" TEXT NOT NULL,
    "invoice_slug" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "merchant_scope" TEXT NOT NULL,
    "provider_reference" TEXT,
    "checkout_reference" TEXT,
    "review_reason" TEXT,
    "amount_minor" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NPR',
    "status" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verified_at" TIMESTAMPTZ(6),

    CONSTRAINT "subscription_payments_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "subscription_plan_features" (
    "version_slug" TEXT NOT NULL,
    "feature_key" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL,
    "quota" INTEGER,

    CONSTRAINT "subscription_plan_features_pkey" PRIMARY KEY ("version_slug","feature_key")
);

-- CreateTable
CREATE TABLE "subscription_plan_prices" (
    "slug" TEXT NOT NULL,
    "version_slug" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NPR',
    "amount_minor" INTEGER NOT NULL,
    "interval" TEXT NOT NULL,

    CONSTRAINT "subscription_plan_prices_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "subscription_plan_versions" (
    "slug" TEXT NOT NULL,
    "plan_slug" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "effective_from" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "trial_days" INTEGER NOT NULL,
    "grace_days" INTEGER NOT NULL,

    CONSTRAINT "subscription_plan_versions_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "subscription_plans" (
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("slug")
);

-- CreateIndex
CREATE UNIQUE INDEX "business_subscriptions_business_slug_key" ON "business_subscriptions"("business_slug");

-- CreateIndex
CREATE INDEX "business_subscriptions_status_period_end_idx" ON "business_subscriptions"("status", "period_end");

-- CreateIndex
CREATE INDEX "business_subscriptions_status_trial_ends_at_idx" ON "business_subscriptions"("status", "trial_ends_at");

-- CreateIndex
CREATE INDEX "business_subscriptions_status_grace_ends_at_idx" ON "business_subscriptions"("status", "grace_ends_at");

-- CreateIndex
CREATE INDEX "business_subscriptions_price_slug_idx" ON "business_subscriptions"("price_slug");

-- CreateIndex
CREATE UNIQUE INDEX "business_subscriptions_slug_business_slug_key" ON "business_subscriptions"("slug", "business_slug");

-- CreateIndex
CREATE INDEX "subscription_events_subscription_slug_slug_idx" ON "subscription_events"("subscription_slug", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_invoices_invoice_number_key" ON "subscription_invoices"("invoice_number");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_invoices_receipt_number_key" ON "subscription_invoices"("receipt_number");

-- CreateIndex
CREATE INDEX "subscription_invoices_business_slug_slug_idx" ON "subscription_invoices"("business_slug", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_one_open_invoice" ON "subscription_invoices"("subscription_slug") WHERE (status = 'open'::text);

-- CreateIndex
CREATE UNIQUE INDEX "subscription_invoices_subscription_slug_period_start_key" ON "subscription_invoices"("subscription_slug", "period_start");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_payments_idempotency_key_key" ON "subscription_payments"("idempotency_key");

-- CreateIndex
CREATE INDEX "subscription_payments_invoice_slug_idx" ON "subscription_payments"("invoice_slug");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_payment_checkout_reference" ON "subscription_payments"("provider", "merchant_scope", "checkout_reference");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_payment_provider_reference" ON "subscription_payments"("provider", "merchant_scope", "provider_reference");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_one_live_payment" ON "subscription_payments"("invoice_slug") WHERE (status <> 'failed'::text);

-- CreateIndex
CREATE UNIQUE INDEX "subscription_plan_prices_version_slug_interval_key" ON "subscription_plan_prices"("version_slug", "interval");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_plan_versions_plan_slug_version_key" ON "subscription_plan_versions"("plan_slug", "version");

-- AddForeignKey
ALTER TABLE "business_subscriptions" ADD CONSTRAINT "business_subscriptions_business_slug_fkey" FOREIGN KEY ("business_slug") REFERENCES "businesses"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_subscriptions" ADD CONSTRAINT "business_subscriptions_price_slug_fkey" FOREIGN KEY ("price_slug") REFERENCES "subscription_plan_prices"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_subscriptions" ADD CONSTRAINT "business_subscriptions_next_price_slug_fkey" FOREIGN KEY ("next_price_slug") REFERENCES "subscription_plan_prices"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_events" ADD CONSTRAINT "subscription_events_subscription_slug_fkey" FOREIGN KEY ("subscription_slug") REFERENCES "business_subscriptions"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_invoices" ADD CONSTRAINT "subscription_invoices_subscription_slug_business_slug_fkey" FOREIGN KEY ("subscription_slug", "business_slug") REFERENCES "business_subscriptions"("slug", "business_slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_invoices" ADD CONSTRAINT "subscription_invoices_price_slug_fkey" FOREIGN KEY ("price_slug") REFERENCES "subscription_plan_prices"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_payments" ADD CONSTRAINT "subscription_payments_invoice_slug_fkey" FOREIGN KEY ("invoice_slug") REFERENCES "subscription_invoices"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_plan_features" ADD CONSTRAINT "subscription_plan_features_version_slug_fkey" FOREIGN KEY ("version_slug") REFERENCES "subscription_plan_versions"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_plan_prices" ADD CONSTRAINT "subscription_plan_prices_version_slug_fkey" FOREIGN KEY ("version_slug") REFERENCES "subscription_plan_versions"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_plan_versions" ADD CONSTRAINT "subscription_plan_versions_plan_slug_fkey" FOREIGN KEY ("plan_slug") REFERENCES "subscription_plans"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE subscription_plan_versions ADD CONSTRAINT subscription_version_values
  CHECK (version > 0 AND trial_days BETWEEN 0 AND 366 AND grace_days BETWEEN 0 AND 366);
ALTER TABLE subscription_plan_prices ADD CONSTRAINT subscription_price_values
  CHECK (amount_minor > 0 AND currency = 'NPR' AND interval IN ('monthly', 'yearly'));
ALTER TABLE subscription_plan_features ADD CONSTRAINT subscription_feature_values CHECK (quota >= 0);
ALTER TABLE business_subscriptions ADD CONSTRAINT subscription_state_values
  CHECK (status IN ('pending','trialing','active','past_due','expired','cancelled','suspended')
    AND (suspended_from IS NOT NULL) = (status = 'suspended')
    AND (period_start IS NULL) = (period_end IS NULL)
    AND (period_end IS NULL OR period_end > period_start)
    AND (anchor_day IS NULL OR anchor_day BETWEEN 1 AND 31));
ALTER TABLE subscription_invoices ADD CONSTRAINT subscription_invoice_values
  CHECK (currency = 'NPR' AND subtotal_minor > 0 AND tax_minor >= 0 AND tax_basis_points BETWEEN 0 AND 10000
    AND total_minor::bigint = subtotal_minor::bigint + tax_minor
    AND purpose IN ('activation', 'renewal') AND status IN ('open', 'paid', 'void')
    AND (purpose = 'renewal') = (period_start IS NOT NULL)
    AND (status = 'paid') = (paid_at IS NOT NULL AND receipt_number IS NOT NULL)
    AND (paid_at IS NULL) = (receipt_number IS NULL));
ALTER TABLE subscription_payments ADD CONSTRAINT platform_payment_values
  CHECK (currency = 'NPR' AND amount_minor > 0 AND status IN ('pending','requires_review','confirmed','failed')
    AND (status NOT IN ('confirmed','failed') OR (provider_reference IS NOT NULL AND verified_at IS NOT NULL)));

CREATE FUNCTION preserve_subscription_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Published subscription history cannot be changed';
END;
$$;

CREATE TRIGGER subscription_immutable_version BEFORE UPDATE OR DELETE ON subscription_plan_versions
  FOR EACH ROW EXECUTE FUNCTION preserve_subscription_history();
CREATE TRIGGER subscription_immutable_price BEFORE UPDATE OR DELETE ON subscription_plan_prices
  FOR EACH ROW EXECUTE FUNCTION preserve_subscription_history();
CREATE TRIGGER subscription_immutable_feature BEFORE UPDATE OR DELETE ON subscription_plan_features
  FOR EACH ROW EXECUTE FUNCTION preserve_subscription_history();
CREATE TRIGGER subscription_immutable_event BEFORE UPDATE OR DELETE ON subscription_events
  FOR EACH ROW EXECUTE FUNCTION preserve_subscription_history();

CREATE FUNCTION preserve_subscription_invoice() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status <> 'open' OR
     (to_jsonb(NEW) - ARRAY['status','paid_at','receipt_number']) IS DISTINCT FROM
     (to_jsonb(OLD) - ARRAY['status','paid_at','receipt_number']) THEN
    RAISE EXCEPTION 'Issued subscription invoice values cannot be changed';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER subscription_invoice_values_immutable BEFORE UPDATE ON subscription_invoices
  FOR EACH ROW EXECUTE FUNCTION preserve_subscription_invoice();
CREATE TRIGGER subscription_invoice_no_delete BEFORE DELETE ON subscription_invoices
  FOR EACH ROW EXECUTE FUNCTION preserve_subscription_history();

CREATE FUNCTION preserve_platform_payment() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status IN ('confirmed', 'failed') OR
     (OLD.checkout_reference IS NOT NULL AND NEW.checkout_reference IS DISTINCT FROM OLD.checkout_reference) OR
     (to_jsonb(NEW) - ARRAY['status','provider_reference','checkout_reference','review_reason','verified_at']) IS DISTINCT FROM
     (to_jsonb(OLD) - ARRAY['status','provider_reference','checkout_reference','review_reason','verified_at']) THEN
    RAISE EXCEPTION 'Platform payment identity and verified results are immutable';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER platform_payment_values_immutable BEFORE UPDATE ON subscription_payments
  FOR EACH ROW EXECUTE FUNCTION preserve_platform_payment();
CREATE TRIGGER platform_payment_no_delete BEFORE DELETE ON subscription_payments
  FOR EACH ROW EXECUTE FUNCTION preserve_subscription_history();
