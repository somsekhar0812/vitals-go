-- A slot may be referenced by many historical (cancelled/rejected) appointments
-- but only one ACTIVE (requested/confirmed) appointment at a time. Replace the
-- blanket unique index on slotId with a partial unique index over active states.
DROP INDEX IF EXISTS "appointments_slotId_key";

-- Release slot references held by terminal appointments so freed slots can be
-- rebooked (prevents the unique-constraint failure on re-book).
UPDATE "appointments" SET "slotId" = NULL
  WHERE "status" IN ('CANCELLED', 'REJECTED', 'COMPLETED');

CREATE UNIQUE INDEX "appointments_active_slot_key"
  ON "appointments" ("slotId")
  WHERE "status" IN ('REQUESTED', 'CONFIRMED');
