-- Tells development fixtures apart from real hospitals, so only samples are labelled as samples.
ALTER TABLE "hospitals" ADD COLUMN "isSample" BOOLEAN NOT NULL DEFAULT false;
UPDATE "hospitals" SET "isSample" = true WHERE "id" IN (
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003'
);
