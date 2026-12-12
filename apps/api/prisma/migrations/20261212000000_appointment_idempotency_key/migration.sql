-- Add optional idempotency key for appointment creation (duplicate-tap protection).
-- NULLs are distinct in Postgres unique indexes, so appointments without a key
-- are unaffected and may coexist freely.
ALTER TABLE "appointments" ADD COLUMN "idempotencyKey" TEXT;

CREATE UNIQUE INDEX "appointments_travelerId_idempotencyKey_key"
  ON "appointments" ("travelerId", "idempotencyKey");
