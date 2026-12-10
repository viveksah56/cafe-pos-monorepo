-- UX-001: Offline synchronization, customer loyalty ledger, and delivery/courier management

CREATE TABLE "sync_operations" (
  "slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "outlet_slug" TEXT NOT NULL,
  "device_slug" TEXT NOT NULL,
  "operation_id" TEXT NOT NULL,
  "operation_type" TEXT NOT NULL,
  "base_version" INTEGER NOT NULL DEFAULT 0,
  "payload_json" JSONB NOT NULL DEFAULT '{}',
  "status" TEXT NOT NULL,
  "conflict_reason" TEXT,
  "result_json" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sync_operations_pkey" PRIMARY KEY ("slug")
);
CREATE UNIQUE INDEX "sync_operations_idempotency_key" ON "sync_operations"("outlet_slug", "device_slug", "operation_id");
CREATE INDEX "sync_operations_business_slug_outlet_slug_created_at_idx" ON "sync_operations"("business_slug", "outlet_slug", "created_at" DESC);

CREATE TABLE "sync_conflicts" (
  "slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "outlet_slug" TEXT NOT NULL,
  "operation_slug" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'open',
  "resolved_by_user_slug" TEXT,
  "resolution_note" TEXT,
  "resolved_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sync_conflicts_pkey" PRIMARY KEY ("slug")
);
CREATE INDEX "sync_conflicts_business_slug_outlet_slug_status_created_at_idx" ON "sync_conflicts"("business_slug", "outlet_slug", "status", "created_at" DESC);

CREATE TABLE "customers" (
  "slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "phone" TEXT,
  "email" TEXT,
  "marketing_opt_in" BOOLEAN NOT NULL DEFAULT false,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "customers_pkey" PRIMARY KEY ("slug")
);
CREATE INDEX "customers_business_slug_created_at_idx" ON "customers"("business_slug", "created_at" DESC);
CREATE INDEX "customers_business_slug_phone_idx" ON "customers"("business_slug", "phone");

CREATE TABLE "loyalty_programs" (
  "slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "earn_points" INTEGER NOT NULL,
  "earn_per_amount_paisa" INTEGER NOT NULL,
  "redeem_points" INTEGER NOT NULL,
  "reward_amount_paisa" INTEGER NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "loyalty_programs_pkey" PRIMARY KEY ("slug")
);
CREATE UNIQUE INDEX "loyalty_programs_business_version_key" ON "loyalty_programs"("business_slug", "version");
CREATE INDEX "loyalty_programs_business_slug_created_at_idx" ON "loyalty_programs"("business_slug", "created_at" DESC);

CREATE TABLE "loyalty_accounts" (
  "slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "customer_slug" TEXT NOT NULL,
  "program_slug" TEXT NOT NULL,
  "points_balance" INTEGER NOT NULL DEFAULT 0,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "loyalty_accounts_pkey" PRIMARY KEY ("slug")
);
CREATE UNIQUE INDEX "loyalty_accounts_business_customer_key" ON "loyalty_accounts"("business_slug", "customer_slug");
CREATE INDEX "loyalty_accounts_business_slug_idx" ON "loyalty_accounts"("business_slug");

CREATE TABLE "loyalty_ledger_entries" (
  "slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "outlet_slug" TEXT,
  "account_slug" TEXT NOT NULL,
  "event_type" TEXT NOT NULL,
  "points_delta" INTEGER NOT NULL,
  "reference_type" TEXT,
  "reference_slug" TEXT,
  "rule_version" INTEGER NOT NULL,
  "reason" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "loyalty_ledger_entries_pkey" PRIMARY KEY ("slug")
);
CREATE UNIQUE INDEX "loyalty_ledger_idempotency_key" ON "loyalty_ledger_entries"("business_slug", "event_type", "reference_type", "reference_slug");
CREATE INDEX "loyalty_ledger_entries_account_slug_created_at_idx" ON "loyalty_ledger_entries"("account_slug", "created_at" DESC);

CREATE TABLE "couriers" (
  "slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "outlet_slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "vehicle_type" TEXT NOT NULL,
  "available" BOOLEAN NOT NULL DEFAULT true,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "couriers_pkey" PRIMARY KEY ("slug")
);
CREATE INDEX "couriers_business_slug_outlet_slug_available_idx" ON "couriers"("business_slug", "outlet_slug", "available");

CREATE TABLE "deliveries" (
  "slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "outlet_slug" TEXT NOT NULL,
  "order_slug" TEXT NOT NULL,
  "courier_slug" TEXT,
  "delivery_address" TEXT NOT NULL,
  "instructions" TEXT,
  "delivery_fee_paisa" INTEGER NOT NULL DEFAULT 0,
  "cod_collectible_paisa" INTEGER NOT NULL DEFAULT 0,
  "cod_collected_paisa" INTEGER NOT NULL DEFAULT 0,
  "cod_remitted" BOOLEAN NOT NULL DEFAULT false,
  "status" TEXT NOT NULL DEFAULT 'REQUESTED',
  "proof_note" TEXT,
  "assigned_at" TIMESTAMPTZ(6),
  "picked_up_at" TIMESTAMPTZ(6),
  "delivered_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "deliveries_pkey" PRIMARY KEY ("slug")
);
CREATE UNIQUE INDEX "deliveries_outlet_order_key" ON "deliveries"("outlet_slug", "order_slug");
CREATE INDEX "deliveries_business_slug_outlet_slug_status_created_at_idx" ON "deliveries"("business_slug", "outlet_slug", "status", "created_at" DESC);

CREATE TABLE "delivery_events" (
  "slug" TEXT NOT NULL,
  "delivery_slug" TEXT NOT NULL,
  "actor_user_slug" TEXT,
  "from_status" TEXT,
  "to_status" TEXT NOT NULL,
  "note" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "delivery_events_pkey" PRIMARY KEY ("slug")
);
CREATE INDEX "delivery_events_delivery_slug_created_at_idx" ON "delivery_events"("delivery_slug", "created_at" ASC);
