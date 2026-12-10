-- AUTH-001: Self-service password reset, TOTP MFA, recovery codes, step-up challenges, and account recovery

ALTER TABLE "staff_sessions"
  ADD COLUMN IF NOT EXISTS "mfa_verified_at" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "recent_auth_at" TIMESTAMPTZ(6);

CREATE TABLE "password_reset_tokens" (
  "slug" TEXT NOT NULL,
  "user_slug" TEXT NOT NULL,
  "token_hash" TEXT NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "consumed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("slug"),
  CONSTRAINT "password_reset_tokens_user_slug_fkey" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE NO ACTION ON UPDATE NO ACTION
);

CREATE UNIQUE INDEX "password_reset_tokens_token_hash_key" ON "password_reset_tokens"("token_hash");
CREATE INDEX "password_reset_tokens_user_slug_created_at_idx" ON "password_reset_tokens"("user_slug", "created_at" DESC);
CREATE INDEX "password_reset_tokens_expires_at_idx" ON "password_reset_tokens"("expires_at");

CREATE TABLE "user_mfa_methods" (
  "slug" TEXT NOT NULL,
  "user_slug" TEXT NOT NULL,
  "method_type" TEXT NOT NULL,
  "encrypted_secret" TEXT NOT NULL,
  "enabled_at" TIMESTAMPTZ(6),
  "last_used_time_step" INTEGER,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "user_mfa_methods_pkey" PRIMARY KEY ("slug"),
  CONSTRAINT "user_mfa_methods_user_slug_fkey" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE NO ACTION ON UPDATE NO ACTION
);

CREATE UNIQUE INDEX "user_mfa_methods_user_method_key" ON "user_mfa_methods"("user_slug", "method_type");
CREATE INDEX "user_mfa_methods_user_slug_idx" ON "user_mfa_methods"("user_slug");

CREATE TABLE "mfa_recovery_codes" (
  "slug" TEXT NOT NULL,
  "user_slug" TEXT NOT NULL,
  "code_hash" TEXT NOT NULL,
  "consumed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "mfa_recovery_codes_pkey" PRIMARY KEY ("slug"),
  CONSTRAINT "mfa_recovery_codes_user_slug_fkey" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE NO ACTION ON UPDATE NO ACTION
);

CREATE UNIQUE INDEX "mfa_recovery_codes_code_hash_key" ON "mfa_recovery_codes"("code_hash");
CREATE INDEX "mfa_recovery_codes_user_slug_consumed_at_idx" ON "mfa_recovery_codes"("user_slug", "consumed_at");

CREATE TABLE "auth_challenges" (
  "slug" TEXT NOT NULL,
  "user_slug" TEXT NOT NULL,
  "purpose" TEXT NOT NULL,
  "session_token_hash" TEXT,
  "scope_action" TEXT,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "consumed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "auth_challenges_pkey" PRIMARY KEY ("slug"),
  CONSTRAINT "auth_challenges_user_slug_fkey" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE NO ACTION ON UPDATE NO ACTION
);

CREATE INDEX "auth_challenges_user_slug_purpose_expires_at_idx" ON "auth_challenges"("user_slug", "purpose", "expires_at");

CREATE TABLE "account_recovery_requests" (
  "slug" TEXT NOT NULL,
  "user_slug" TEXT NOT NULL,
  "business_slug" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "verification_evidence" TEXT NOT NULL,
  "reviewed_by_user_slug" TEXT,
  "resolved_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "account_recovery_requests_pkey" PRIMARY KEY ("slug"),
  CONSTRAINT "account_recovery_requests_user_slug_fkey" FOREIGN KEY ("user_slug") REFERENCES "users"("slug") ON DELETE NO ACTION ON UPDATE NO ACTION
);

CREATE INDEX "account_recovery_requests_business_slug_status_created_at_idx" ON "account_recovery_requests"("business_slug", "status", "created_at" DESC);
CREATE INDEX "account_recovery_requests_user_slug_created_at_idx" ON "account_recovery_requests"("user_slug", "created_at" DESC);
