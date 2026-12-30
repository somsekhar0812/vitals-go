import "dotenv/config";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppointmentsService } from "./appointments.service.js";
import { DoctorsService } from "../doctors/doctors.service.js";
import { PrismaService } from "../database/prisma.service.js";
import type { NotificationsService } from "../notifications/notifications.service.js";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (process.env.RUN_INTEGRATION_TESTS === "true") {
  if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL is required for integration tests.");
  process.env.DATABASE_URL = testDatabaseUrl;
}
const integration = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(testDatabaseUrl);
const prisma = new PrismaService();
const doctors = new DoctorsService(prisma);
const appointmentChanged = vi.fn();
const service = new AppointmentsService(prisma, { appointmentChanged } as unknown as NotificationsService);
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
        appointments: { none: {} },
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

  it("reschedules a pending request to a different available slot and frees the old one", async () => {
    const slots = await doctors.getSlots(doctorIds[0], date, 1, 20);
    const available = slots.items.filter((item) => item.available);
    const [first, second] = available;
    if (!first || !second) throw new Error("Need two seeded slots");
    const created = await service.create(travelerId, { doctorId: doctorIds[0], slotId: first.id, date });
    const moved = await service.reschedule(travelerId, created.id, { slotId: second.id, date });
    expect(moved.id).toBe(created.id);
    expect(moved.slotId).toBe(second.id);
    const oldSlot = await prisma.appointmentSlot.findUnique({ where: { id: first.id } });
    const newSlot = await prisma.appointmentSlot.findUnique({ where: { id: second.id } });
    expect(oldSlot?.status).toBe("AVAILABLE");
    expect(newSlot?.status).toBe("BOOKED");
    // Cannot reschedule onto an unavailable/foreign slot.
    await expect(service.reschedule(travelerId, created.id, { slotId: second.id, date })).rejects.toThrow();
  });

  it("allows a freed slot to be rebooked after cancellation (no unique-constraint failure)", async () => {
    const body = await request();
    const created = await service.create(travelerId, body);
    const cancelled = await service.cancel(travelerId, created.id);
    expect(cancelled.status).toBe("cancelled");
    // The same slot is now free and another traveler can book it.
    const rebooked = await service.create(otherTravelerId, body);
    expect(rebooked.status).toBe("requested");
    expect(rebooked.slotId).toBe(created.slotId);
    // Clean up the other traveler's rebooking so afterEach's slot reset covers it.
    await prisma.appointment.updateMany({ where: { travelerId: otherTravelerId }, data: { slotId: null } });
    await prisma.appointmentSlot.updateMany({ where: { id: created.slotId, status: "BOOKED" }, data: { status: "AVAILABLE" } });
    await prisma.appointment.deleteMany({ where: { travelerId: otherTravelerId } });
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

  async function confirmed() {
    const created = await service.create(travelerId, await request());
    await prisma.appointment.update({ where: { id: created.id }, data: { status: "CONFIRMED" } });
    return created;
  }

  it("cancels an upcoming confirmed appointment and frees its slot", async () => {
    const created = await confirmed();
    await expect(service.cancel(otherTravelerId, created.id)).rejects.toThrow();
    expect((await service.cancel(travelerId, created.id)).status).toBe("cancelled");
    const slot = await prisma.appointmentSlot.findUnique({ where: { id: created.slotId } });
    expect(slot?.status).toBe("AVAILABLE");
  });

  it("sends a rescheduled confirmed appointment back to the hospital for confirmation", async () => {
    const created = await confirmed();
    const next = await request(0, 0);
    const moved = await service.reschedule(travelerId, created.id, { slotId: next.slotId, date });
    expect(moved.slotId).toBe(next.slotId);
    expect(moved.status).toBe("requested");
    expect(moved.confirmationStatus).toBe("not_confirmed");
  });

  it("rejects past slots, and changes to completed or already started appointments", async () => {
    const created = await confirmed();
    const next = await request();
    const conflict = { response: { code: "INVALID_STATUS_TRANSITION" } };
    // Point it at a temporary slot that began a minute ago.
    const startsAt = new Date(Date.now() - 60_000);
    const past = await prisma.appointmentSlot.create({
      data: { doctorId: doctorIds[0], startsAt, endsAt: new Date(startsAt.getTime() + 1_800_000), timezone: "Asia/Kolkata", status: "BOOKED" },
    });
    try {
      await prisma.appointmentSlot.update({ where: { id: past.id }, data: { status: "AVAILABLE" } });
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(startsAt);
      await expect(service.create(otherTravelerId, { doctorId: doctorIds[0], slotId: past.id, date: today }))
        .rejects.toMatchObject({ response: { code: "SLOT_UNAVAILABLE" } });
      const shown = await doctors.getSlots(doctorIds[0], today, 1, 100);
      expect(shown.items.find((slot) => slot.id === past.id)?.available).toBe(false);
      await prisma.appointment.update({ where: { id: created.id }, data: { slotId: past.id } });
      await expect(service.cancel(travelerId, created.id)).rejects.toMatchObject(conflict);
      await expect(service.reschedule(travelerId, created.id, { slotId: next.slotId, date })).rejects.toMatchObject(conflict);
    } finally {
      await prisma.appointment.update({ where: { id: created.id }, data: { slotId: created.slotId } });
      await prisma.appointmentSlot.delete({ where: { id: past.id } });
    }
    await prisma.appointment.update({ where: { id: created.id }, data: { status: "COMPLETED" } });
    await expect(service.cancel(travelerId, created.id)).rejects.toMatchObject(conflict);
  });

  it("lets several people book different times at the same moment", async () => {
    const slots = (await doctors.getSlots(doctorIds[0], date, 1, 20)).items.filter((slot) => slot.available).slice(0, 5);
    const people = await Promise.all(
      slots.map((_, index) => prisma.user.create({ data: { email: `crowd-${index}-${Date.now()}@example.test` }, select: { id: true } })),
    );
    try {
      const results = await Promise.allSettled(slots.map((slot, i) => service.create(people[i].id, { doctorId: doctorIds[0], slotId: slot.id, date })));
      expect(slots.length).toBeGreaterThan(2);
      expect(results.map((result) => result.status)).toEqual(slots.map(() => "fulfilled"));
    } finally {
      const ids = people.map((person) => person.id);
      await prisma.appointment.deleteMany({ where: { travelerId: { in: ids } } });
      await prisma.appointmentSlot.updateMany({ where: { id: { in: slots.map((slot) => slot.id) } }, data: { status: "AVAILABLE" } });
      await prisma.user.deleteMany({ where: { id: { in: ids } } });
    }
  });
});
