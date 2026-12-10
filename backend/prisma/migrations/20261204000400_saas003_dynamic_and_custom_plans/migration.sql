-- AlterTable: subscription_plans (additive columns preserving existing rows)
ALTER TABLE "subscription_plans"
    ADD COLUMN "plan_type" TEXT NOT NULL DEFAULT 'standard',
    ADD COLUMN "status" TEXT NOT NULL DEFAULT 'published',
    ADD COLUMN "visibility" TEXT NOT NULL DEFAULT 'public',
    ADD COLUMN "is_recommended" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "display_order" INTEGER NOT NULL DEFAULT 100,
    ADD COLUMN "badge_label" TEXT,
    ADD COLUMN "icon_name" TEXT,
    ADD COLUMN "accent_color" TEXT,
    ADD COLUMN "support_level" TEXT NOT NULL DEFAULT 'standard',
    ADD COLUMN "is_quote_based" BOOLEAN NOT NULL DEFAULT false;

-- Synchronize status from existing active flag for pre-existing plans
UPDATE "subscription_plans"
SET "status" = CASE WHEN "active" THEN 'published' ELSE 'draft' END;

-- AlterTable: subscription_plan_versions (additive columns preserving existing versions)
ALTER TABLE "subscription_plan_versions"
    ADD COLUMN "is_published" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN "notes" TEXT;

-- CreateTable: subscription_feature_definitions
CREATE TABLE "subscription_feature_definitions" (
    "key" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "availability_status" TEXT NOT NULL DEFAULT 'enforced',
    "is_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 100,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subscription_feature_definitions_pkey" PRIMARY KEY ("key")
);

-- CreateTable: subscription_plan_limits
CREATE TABLE "subscription_plan_limits" (
    "version_slug" TEXT NOT NULL,
    "limit_key" TEXT NOT NULL,
    "quota" INTEGER,
    "enforced" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "subscription_plan_limits_pkey" PRIMARY KEY ("version_slug","limit_key")
);

-- CreateTable: custom_plan_assignments
CREATE TABLE "custom_plan_assignments" (
    "slug" TEXT NOT NULL,
    "plan_slug" TEXT NOT NULL,
    "business_slug" TEXT NOT NULL,
    "assigned_by" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'offered',
    "expires_at" TIMESTAMPTZ(6),
    "accepted_at" TIMESTAMPTZ(6),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "custom_plan_assignments_pkey" PRIMARY KEY ("slug")
);

-- CreateTable: custom_plan_requests
CREATE TABLE "custom_plan_requests" (
    "slug" TEXT NOT NULL,
    "business_slug" TEXT NOT NULL,
    "requested_by" TEXT NOT NULL,
    "contact_email" TEXT,
    "requested_outlets" INTEGER,
    "requested_staff" INTEGER,
    "requested_features" JSONB NOT NULL DEFAULT '[]',
    "notes" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'submitted',
    "quoted_plan_slug" TEXT,
    "quoted_price_minor" INTEGER,
    "quoted_interval" TEXT,
    "quote_expires_at" TIMESTAMPTZ(6),
    "admin_notes" TEXT,
    "reviewed_by" TEXT,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "custom_plan_requests_pkey" PRIMARY KEY ("slug")
);

-- CreateIndex
CREATE INDEX "subscription_plans_status_visibility_display_order_idx" ON "subscription_plans"("status", "visibility", "display_order");
CREATE INDEX "subscription_feature_definitions_category_display_order_idx" ON "subscription_feature_definitions"("category", "display_order");
CREATE INDEX "custom_plan_assignments_business_slug_status_idx" ON "custom_plan_assignments"("business_slug", "status");
CREATE UNIQUE INDEX "custom_plan_assignments_plan_slug_business_slug_key" ON "custom_plan_assignments"("plan_slug", "business_slug");
CREATE INDEX "custom_plan_requests_business_slug_status_idx" ON "custom_plan_requests"("business_slug", "status");
CREATE INDEX "custom_plan_requests_status_created_at_idx" ON "custom_plan_requests"("status", "created_at");

-- Relax subscription_price_values check constraint for free/quote plans (amount_minor >= 0) and quarterly billing
ALTER TABLE "subscription_plan_prices" DROP CONSTRAINT "subscription_price_values";
ALTER TABLE "subscription_plan_prices" ADD CONSTRAINT "subscription_price_values"
    CHECK ("amount_minor" >= 0 AND "currency" = 'NPR' AND "interval" IN ('monthly', 'quarterly', 'yearly'));

-- AddForeignKey
ALTER TABLE "subscription_plan_limits" ADD CONSTRAINT "subscription_plan_limits_version_slug_fkey" FOREIGN KEY ("version_slug") REFERENCES "subscription_plan_versions"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "custom_plan_assignments" ADD CONSTRAINT "custom_plan_assignments_plan_slug_fkey" FOREIGN KEY ("plan_slug") REFERENCES "subscription_plans"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "custom_plan_assignments" ADD CONSTRAINT "custom_plan_assignments_business_slug_fkey" FOREIGN KEY ("business_slug") REFERENCES "businesses"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "custom_plan_requests" ADD CONSTRAINT "custom_plan_requests_business_slug_fkey" FOREIGN KEY ("business_slug") REFERENCES "businesses"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "custom_plan_requests" ADD CONSTRAINT "custom_plan_requests_quoted_plan_slug_fkey" FOREIGN KEY ("quoted_plan_slug") REFERENCES "subscription_plans"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;
