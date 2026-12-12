import "dotenv/config";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AppointmentsService } from "./appointments.service.js";
import { DoctorsService } from "../doctors/doctors.service.js";
import { PrismaService } from "../database/prisma.service.js";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (process.env.RUN_INTEGRATION_TESTS === "true") {
  if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL is required for integration tests.");
  process.env.DATABASE_URL = testDatabaseUrl;
}
const integration = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(testDatabaseUrl);
const prisma = new PrismaService();
const doctors = new DoctorsService(prisma);
const service = new AppointmentsService(prisma);
const doctorIds = [
  "20000000-0000-4000-8000-000000000001",
  "20000000-0000-4000-8000-000000000002",
];

describe.skipIf(!integration)("AppointmentsService PostgreSQL workflow", () => {
  let travelerId: string;
  let otherTravelerId: string;
  let date: string;

  beforeAll(async () => {
    await prisma.$connect();
    await prisma.appointmentSlot.updateMany({
      where: {
        doctorId: { in: doctorIds },
        status: "BOOKED",
        appointment: { is: null },
      },
      data: { status: "AVAILABLE" },
    });
  });

  beforeEach(async () => {
    const today = new Date();
    today.setUTCDate(today.getUTCDate() + 10);
    date = today.toISOString().slice(0, 10);
    const tag = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const [traveler, other] = await Promise.all([
      prisma.user.create({
        data: { email: `booking-${tag}@example.test` },
        select: { id: true },
      }),
      prisma.user.create({
        data: { email: `other-${tag}@example.test` },
        select: { id: true },
      }),
    ]);
    travelerId = traveler.id;
    otherTravelerId = other.id;
  });

  afterEach(async () => {
    const appointments = await prisma.appointment.findMany({
      where: { travelerId },
      select: { slotId: true },
    });
    const slotIds = appointments
      .map((appointment) => appointment.slotId)
      .filter((id): id is string => id !== null);
    if (slotIds.length > 0) {
      await prisma.appointmentSlot.updateMany({
        where: { id: { in: slotIds }, status: "BOOKED" },
        data: { status: "AVAILABLE" },
      });
    }
    await prisma.appointment.deleteMany({ where: { travelerId } });
    await prisma.user.deleteMany({
      where: { id: { in: [travelerId, otherTravelerId] } },
    });
  });

  afterAll(async () => prisma.$disconnect());

  async function request(doctorIndex = 0, slotIndex = 0) {
    const slots = await doctors.getSlots(doctorIds[doctorIndex], date, 1, 20);
    const available = slots.items.filter((item) => item.available);
    const slot = available[slotIndex];
    if (!slot) throw new Error("No seeded test slot is available");
    return { doctorId: doctorIds[doctorIndex], slotId: slot.id, date };
  }

  it("validates booking fields and calendar dates", async () => {
    await expect(service.create(travelerId, {})).rejects.toThrow();
    await expect(
      service.create(travelerId, {
        ...(await request()),
        date: "2030-02-30",
      }),
    ).rejects.toThrow();
  });

  it("persists a booking transactionally and prevents the slot being booked twice", async () => {
    const body = await request();
    const created = await service.create(travelerId, body);
    expect(created.status).toBe("requested");
    // Persisted in Postgres, but reported as a synthetic, provider-unconfirmed
    // request — the contract the traveler clients rely on for demo labelling.
    expect(created.source).toBe("synthetic-demo");
    expect(created.confirmationStatus).toBe("not_confirmed");
    await expect(service.create(otherTravelerId, body)).rejects.toThrow();
    const persisted = await prisma.appointment.findUnique({
      where: { id: created.id },
    });
    expect(persisted?.travelerId).toBe(travelerId);
  });

  it("returns the same appointment for a repeated idempotency key", async () => {
    const body = await request();
    const key = `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const first = await service.create(travelerId, body, key);
    const second = await service.create(travelerId, body, key);
    expect(second.id).toBe(first.id);
    expect(second.reference).toBe(first.reference);
    const count = await prisma.appointment.count({
      where: { travelerId, idempotencyKey: key },
    });
    expect(count).toBe(1);
  });

  it("prevents overlapping bookings for one traveler", async () => {
    await service.create(travelerId, await request(0));
    await expect(service.create(travelerId, await request(1))).rejects.toThrow();
  });

  it("enforces owner checks and permits one cancellation", async () => {
    const created = await service.create(travelerId, await request());
    await expect(service.getById(otherTravelerId, created.id)).rejects.toThrow();
    await expect(service.cancel(otherTravelerId, created.id)).rejects.toThrow();
    expect((await service.cancel(travelerId, created.id)).status).toBe("cancelled");
    await expect(service.cancel(travelerId, created.id)).rejects.toThrow();
  });
});
