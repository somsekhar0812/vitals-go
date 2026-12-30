-- Email verification, password reset, shared rate limits and hospital-scoped consent.
ALTER TABLE "users" ADD COLUMN "emailVerifiedAt" TIMESTAMPTZ(6);

CREATE TYPE "EmailTokenPurpose" AS ENUM ('VERIFY_EMAIL', 'RESET_PASSWORD');

CREATE TABLE "email_tokens" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "purpose" "EmailTokenPurpose" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "usedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "email_tokens_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "email_tokens_tokenHash_key" ON "email_tokens"("tokenHash");
CREATE INDEX "email_tokens_userId_purpose_createdAt_idx" ON "email_tokens"("userId", "purpose", "createdAt");
ALTER TABLE "email_tokens" ADD CONSTRAINT "email_tokens_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "rate_limits" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetsAt" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("key")
);
CREATE INDEX "rate_limits_resetsAt_idx" ON "rate_limits"("resetsAt");

-- A grant names either one staff member or one hospital.
ALTER TABLE "consents" ALTER COLUMN "recipientId" DROP NOT NULL;
ALTER TABLE "consents" ADD COLUMN "hospitalId" UUID;
CREATE INDEX "consents_hospitalId_status_expiresAt_idx" ON "consents"("hospitalId", "status", "expiresAt");
ALTER TABLE "consents" ADD CONSTRAINT "consents_hospitalId_fkey"
  FOREIGN KEY ("hospitalId") REFERENCES "hospitals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "consents" ADD CONSTRAINT "consents_one_recipient_check"
  CHECK (("recipientId" IS NULL) <> ("hospitalId" IS NULL));
