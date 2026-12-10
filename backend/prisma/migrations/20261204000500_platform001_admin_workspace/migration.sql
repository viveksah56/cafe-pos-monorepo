-- CreateTable
CREATE TABLE "platform_settings" (
    "key" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "value" JSONB NOT NULL DEFAULT '{}',
    "updated_by" TEXT,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "platform_feature_flags" (
    "key" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT NOT NULL DEFAULT '',
    "rollout_scope" TEXT NOT NULL DEFAULT 'global',
    "target_businesses" JSONB NOT NULL DEFAULT '[]',
    "updated_by" TEXT,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "platform_feature_flags_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "announcements" (
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'info',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "target_scope" TEXT NOT NULL DEFAULT 'all',
    "published_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "announcements_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "support_tickets" (
    "slug" TEXT NOT NULL,
    "business_slug" TEXT NOT NULL,
    "requester_slug" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'general',
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "status" TEXT NOT NULL DEFAULT 'open',
    "assigned_to" TEXT,
    "resolved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "support_ticket_messages" (
    "slug" TEXT NOT NULL,
    "ticket_slug" TEXT NOT NULL,
    "sender_slug" TEXT NOT NULL,
    "is_internal" BOOLEAN NOT NULL DEFAULT false,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_ticket_messages_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "subscription_coupons" (
    "slug" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "discount_type" TEXT NOT NULL,
    "discount_value" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "max_redemptions" INTEGER,
    "redemption_count" INTEGER NOT NULL DEFAULT 0,
    "valid_from" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6),
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subscription_coupons_pkey" PRIMARY KEY ("slug")
);

-- CreateIndex
CREATE INDEX "platform_settings_category_idx" ON "platform_settings"("category");
CREATE INDEX "announcements_status_published_at_idx" ON "announcements"("status", "published_at");
CREATE INDEX "support_tickets_business_slug_status_idx" ON "support_tickets"("business_slug", "status");
CREATE INDEX "support_tickets_status_priority_created_at_idx" ON "support_tickets"("status", "priority", "created_at");
CREATE INDEX "support_ticket_messages_ticket_slug_created_at_idx" ON "support_ticket_messages"("ticket_slug", "created_at");
CREATE UNIQUE INDEX "subscription_coupons_code_key" ON "subscription_coupons"("code");
CREATE INDEX "subscription_coupons_active_expires_at_idx" ON "subscription_coupons"("active", "expires_at");

-- AddForeignKey
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_business_slug_fkey" FOREIGN KEY ("business_slug") REFERENCES "businesses"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "support_ticket_messages" ADD CONSTRAINT "support_ticket_messages_ticket_slug_fkey" FOREIGN KEY ("ticket_slug") REFERENCES "support_tickets"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;
