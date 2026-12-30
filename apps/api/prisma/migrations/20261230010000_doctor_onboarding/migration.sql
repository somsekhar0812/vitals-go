-- Doctors can be typed in by a hospital or filled in from the government registry.
CREATE TYPE "DoctorSource" AS ENUM ('MANUAL', 'HPR');

ALTER TABLE "doctors"
  ADD COLUMN "isListed" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "source" "DoctorSource" NOT NULL DEFAULT 'MANUAL',
  ADD COLUMN "registrationNumber" TEXT,
  ADD COLUMN "medicalCouncil" TEXT,
  ADD COLUMN "hprId" TEXT,
  ADD COLUMN "registryCheckedAt" TIMESTAMPTZ(6);

CREATE UNIQUE INDEX "doctors_hospitalId_hprId_key" ON "doctors"("hospitalId", "hprId");
CREATE UNIQUE INDEX "doctors_hospitalId_medicalCouncil_registrationNumber_key"
  ON "doctors"("hospitalId", "medicalCouncil", "registrationNumber");

-- Specialties a hospital can choose from.
INSERT INTO "specialties" ("id", "name") VALUES
  (gen_random_uuid(), 'Anaesthesiology'), (gen_random_uuid(), 'Cardiology'),
  (gen_random_uuid(), 'Cardiothoracic Surgery'), (gen_random_uuid(), 'Dentistry'),
  (gen_random_uuid(), 'Dermatology'), (gen_random_uuid(), 'Endocrinology'),
  (gen_random_uuid(), 'ENT'), (gen_random_uuid(), 'Gastroenterology'),
  (gen_random_uuid(), 'General Medicine'), (gen_random_uuid(), 'General Surgery'),
  (gen_random_uuid(), 'Nephrology'), (gen_random_uuid(), 'Neurology'),
  (gen_random_uuid(), 'Neurosurgery'), (gen_random_uuid(), 'Oncology'),
  (gen_random_uuid(), 'Ophthalmology'), (gen_random_uuid(), 'Orthopaedics'),
  (gen_random_uuid(), 'Paediatrics'), (gen_random_uuid(), 'Physiotherapy'),
  (gen_random_uuid(), 'Plastic Surgery'), (gen_random_uuid(), 'Psychiatry'),
  (gen_random_uuid(), 'Pulmonology'), (gen_random_uuid(), 'Radiology'),
  (gen_random_uuid(), 'Rheumatology'), (gen_random_uuid(), 'Urology'),
  (gen_random_uuid(), 'Women''s Health')
ON CONFLICT ("name") DO NOTHING;
