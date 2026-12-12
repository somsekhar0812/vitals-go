import "dotenv/config";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../database/prisma.service.js";
import { AccommodationsService } from "../accommodations/accommodations.service.js";
import { AccommodationBookingsService } from "./accommodation-bookings.service.js";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (process.env.RUN_INTEGRATION_TESTS === "true") {
  if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL is required for integration tests.");
  process.env.DATABASE_URL = testDatabaseUrl;
}
const integration = process.env.RUN_INTEGRATION_TESTS === "true" && Boolean(testDatabaseUrl);
const prisma = new PrismaService();
const accommodations = new AccommodationsService(prisma);
const service = new AccommodationBookingsService(prisma, accommodations);

describe.skipIf(!integration)("AccommodationBookingsService PostgreSQL workflow", () => {
  let travelerId: string;
  let otherTravelerId: string;
  let request: {
    propertyId: string;
    checkIn: string;
    checkOut: string;
    guests: number;
  };

  beforeEach(async () => {
    const tag = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const [traveler, other] = await Promise.all([
      prisma.user.create({
        data: { email: `stay-${tag}@example.test` },
        select: { id: true },
      }),
      prisma.user.create({
        data: { email: `stay-other-${tag}@example.test` },
        select: { id: true },
      }),
    ]);
    travelerId = traveler.id;
    otherTravelerId = other.id;
    request = {
      propertyId: "40000000-0000-4000-8000-000000000002",
      checkIn: dateFromToday(7),
      checkOut: dateFromToday(10),
      guests: 2,
    };
  });

  afterEach(async () => {
    await prisma.accommodationBooking.deleteMany({
      where: { travelerId: { in: [travelerId, otherTravelerId] } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [travelerId, otherTravelerId] } },
    });
  });

  afterAll(async () => prisma.$disconnect());

  it("persists a visibly unconfirmed demo reservation request", async () => {
    const booking = await service.create(travelerId, request);
    expect(booking.status).toBe("pending_property_confirmation");
    expect(booking.confirmationStatus).toBe("not_confirmed");
    expect(booking.isDemo).toBe(true);
    expect(booking).not.toHaveProperty("travelerId");
    expect(
      await prisma.accommodationBooking.findUnique({
        where: { id: booking.id },
      }),
    ).not.toBeNull();
  });

  it("does not expose another traveler's reservation", async () => {
    const booking = await service.create(travelerId, request);
    await expect(
      service.getForTraveler(otherTravelerId, booking.id),
    ).rejects.toThrow();
    expect(
      await service.getForTraveler(travelerId, booking.id),
    ).toMatchObject({ id: booking.id });
  });

  it("reflects a persisted property confirmation without claiming an external booking", async () => {
    const booking = await service.create(travelerId, request);
    await prisma.accommodationBooking.update({
      where: { id: booking.id },
      data: { status: "CONFIRMED" },
    });
    await expect(service.getForTraveler(travelerId, booking.id)).resolves.toMatchObject({
      status: "confirmed",
      confirmationStatus: "confirmed_by_property_staff",
      isDemo: true,
    });
  });

  it("rejects invalid dates, capacity, and unknown property identifiers", async () => {
    await expect(
      service.create(travelerId, { ...request, checkIn: "2030-02-30" }),
    ).rejects.toThrow();
    await expect(
      service.create(travelerId, { ...request, guests: 4 }),
    ).rejects.toThrow();
    await expect(
      service.create(travelerId, { ...request, propertyId: "not-a-uuid" }),
    ).rejects.toThrow();
  });

  it("lists only bookings belonging to the authenticated traveler", async () => {
    await service.create(travelerId, request);
    await service.create(otherTravelerId, request);
    const result = await service.listForTraveler(travelerId);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].propertyId).toBe(request.propertyId);
  });
});

function dateFromToday(offsetDays: number): string {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}
