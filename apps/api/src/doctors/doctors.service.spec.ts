import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { DoctorsService } from "./doctors.service.js";
import { PrismaService } from "../database/prisma.service.js";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (process.env.RUN_INTEGRATION_TESTS === "true") {
  if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL is required for integration tests.");
  process.env.DATABASE_URL = testDatabaseUrl;
}
const integration = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(testDatabaseUrl);
const prisma = new PrismaService();
const service = new DoctorsService(prisma);

describe.skipIf(!integration)("DoctorsService PostgreSQL records", () => {
  afterAll(async () => prisma.$disconnect());

  it("searches persisted specialties and doctors with pagination", async () => {
    const specialties = await service.listSpecialties({
      page: 1,
      limit: 10,
    });
    expect(specialties.items.length).toBeGreaterThan(0);

    const doctors = await service.search({
      city: "Mumbai",
      page: 1,
      limit: 10,
    });
    expect(doctors.items.length).toBeGreaterThan(0);
    expect(doctors.items.every((doctor) => doctor.hospital.city === "Mumbai"))
      .toBe(true);
  });

  it("reads persisted slots in the configured local time zone", async () => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + 10);
    const day = date.toISOString().slice(0, 10);
    const slots = await service.getSlots(
      "20000000-0000-4000-8000-000000000001",
      day,
    );
    expect(slots.items.length).toBeGreaterThan(0);
    expect(slots.items[0].startTime).toMatch(/^\d{2}:\d{2}$/);
    expect(slots.items[0].timezone).toBe("Asia/Kolkata");
  });
});
