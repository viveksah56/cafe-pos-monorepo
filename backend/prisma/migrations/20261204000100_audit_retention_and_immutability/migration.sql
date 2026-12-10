-- SEC-003: Audit retention policies, archive batches, export jobs, legal holds, and actor/resource indexes

CREATE INDEX IF NOT EXISTS "audit_logs_actor_created_idx"
  ON "audit_logs" ("business_slug", "actor_user_slug", "created_at" DESC);

CREATE INDEX IF NOT EXISTS "audit_logs_target_created_idx"
  ON "audit_logs" ("business_slug", "target_kind", "target_slug", "created_at" DESC);

CREATE TABLE "audit_retention_policies" (
  "slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "active_retention_days" INTEGER NOT NULL DEFAULT 365,
  "archive_after_days" INTEGER NOT NULL DEFAULT 90,
  "disposal_enabled" BOOLEAN NOT NULL DEFAULT false,
  "created_by_user_slug" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "audit_retention_policies_pkey" PRIMARY KEY ("slug")
);

CREATE UNIQUE INDEX "audit_retention_policies_business_version_key"
  ON "audit_retention_policies" ("business_slug", "version");

CREATE INDEX "audit_retention_policies_business_created_idx"
  ON "audit_retention_policies" ("business_slug", "created_at" DESC);

CREATE TABLE "audit_archive_batches" (
  "slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "policy_slug" TEXT,
  "from_date" TIMESTAMPTZ(6) NOT NULL,
  "to_date" TIMESTAMPTZ(6) NOT NULL,
  "record_count" INTEGER NOT NULL,
  "checksum_sha256" TEXT NOT NULL,
  "storage_location" TEXT NOT NULL,
  "verification_status" TEXT NOT NULL DEFAULT 'verified',
  "verified_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "audit_archive_batches_pkey" PRIMARY KEY ("slug")
);

CREATE INDEX "audit_archive_batches_business_created_idx"
  ON "audit_archive_batches" ("business_slug", "created_at" DESC);

CREATE TABLE "audit_export_jobs" (
  "slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "outlet_slug" TEXT,
  "requested_by_user_slug" TEXT NOT NULL,
  "format" TEXT NOT NULL,
  "filters_json" JSONB NOT NULL DEFAULT '{}',
  "record_count" INTEGER NOT NULL,
  "checksum_sha256" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'completed',
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "audit_export_jobs_pkey" PRIMARY KEY ("slug")
);

CREATE INDEX "audit_export_jobs_business_created_idx"
  ON "audit_export_jobs" ("business_slug", "created_at" DESC);

CREATE INDEX "audit_export_jobs_expires_idx"
  ON "audit_export_jobs" ("expires_at");

CREATE TABLE "audit_legal_holds" (
  "slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "outlet_slug" TEXT,
  "reason" TEXT NOT NULL,
  "reference_code" TEXT,
  "target_kind" TEXT,
  "target_slug" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "placed_by_user_slug" TEXT NOT NULL,
  "released_by_user_slug" TEXT,
  "released_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "audit_legal_holds_pkey" PRIMARY KEY ("slug")
);

CREATE INDEX "audit_legal_holds_business_active_idx"
  ON "audit_legal_holds" ("business_slug", "active", "created_at" DESC);
