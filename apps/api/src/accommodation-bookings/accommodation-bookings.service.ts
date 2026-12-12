import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { Prisma, AccommodationBookingStatus } from "@prisma/client";
import { PrismaService } from "../database/prisma.service.js";
import { AccommodationsService } from "../accommodations/accommodations.service.js";
import {
  validateGuestCount,
  validateStayDates,
} from "../accommodations/accommodation.validation.js";
import type { CreateAccommodationBookingDto } from "./accommodation-bookings.dto.js";

const bookingInclude = {
  property: { select: { name: true, address: true, city: true } },
  roomType: { select: { name: true } },
} satisfies Prisma.AccommodationBookingInclude;

@Injectable()
export class AccommodationBookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accommodations: AccommodationsService,
  ) {}

  async create(travelerId: string, request: CreateAccommodationBookingDto) {
    validateStayDates(request.checkIn, request.checkOut);
    validateGuestCount(request.guests);
    const property = await this.accommodations.requireProperty(
      request.propertyId,
    );
    const roomType = property.roomTypes.find(
      (room) => room.capacity >= request.guests,
    );
    if (!roomType) {
      throw new BadRequestException({
        code: "GUEST_CAPACITY_EXCEEDED",
        message: "Guest count exceeds the listed demo room capacity.",
      });
    }
    const id = randomUUID();
    const booking = await this.prisma.$transaction(async (tx) => {
      const created = await tx.accommodationBooking.create({
        data: {
          id,
          reference: `DEMO-STAY-${id.slice(0, 8).toUpperCase()}`,
          travelerId,
          propertyId: property.id,
          roomTypeId: roomType.id,
          checkIn: this.databaseDate(request.checkIn),
          checkOut: this.databaseDate(request.checkOut),
          guestCount: request.guests,
          status: AccommodationBookingStatus.REQUESTED,
        },
        include: bookingInclude,
      });
      await tx.accessAuditLog.create({
        data: {
          actorId: travelerId,
          resourceType: "accommodation_booking",
          resourceId: created.id,
          action: "CREATE_SYNTHETIC_RESERVATION_REQUEST",
          metadata: { source: "synthetic_demo" },
        },
      });
      return created;
    });
    return this.publicBooking(booking);
  }

  async listForTraveler(travelerId: string, page = 1, limit = 20) {
    const where = { travelerId };
    const [total, bookings] = await this.prisma.$transaction([
      this.prisma.accommodationBooking.count({ where }),
      this.prisma.accommodationBooking.findMany({
        where,
        include: bookingInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      items: bookings.map((booking) => this.publicBooking(booking)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      dataSource: "postgresql",
      isDemo: true,
    };
  }

  async getForTraveler(travelerId: string, bookingId: string) {
    if (!this.isUuid(bookingId)) throw this.notFound();
    const booking = await this.prisma.accommodationBooking.findFirst({
      where: { id: bookingId, travelerId },
      include: bookingInclude,
    });
    if (!booking) throw this.notFound();
    return this.publicBooking(booking);
  }

  private publicBooking(booking: {
    id: string;
    reference: string;
    propertyId: string;
    checkIn: Date;
    checkOut: Date;
    guestCount: number;
    status: string;
    createdAt: Date;
    property: { name: string; address: string; city: string };
    roomType: { name: string };
  }) {
    return {
      id: booking.id,
      reference: booking.reference,
      propertyId: booking.propertyId,
      property: booking.property,
      roomType: booking.roomType.name,
      stay: {
        checkIn: this.isoDate(booking.checkIn),
        checkOut: this.isoDate(booking.checkOut),
      },
      guests: booking.guestCount,
      status: this.publicStatus(booking.status),
      confirmationStatus:
        booking.status === "CONFIRMED"
          ? "confirmed_by_property_staff"
          : "not_confirmed",
      isDemo: true,
      dataSource: "synthetic_demo",
      createdAt: booking.createdAt.toISOString(),
      message:
        booking.status === "CONFIRMED"
          ? "Demo reservation marked confirmed by property staff; it is not an externally verified booking."
          : "Demo reservation request only. The property has not confirmed a booking.",
    };
  }

  private publicStatus(status: string): string {
    switch (status) {
      case "CONFIRMED":
        return "confirmed";
      case "CANCELLED":
        return "cancelled";
      case "REJECTED":
        return "rejected";
      case "COMPLETED":
        return "completed";
      default:
        return "pending_property_confirmation";
    }
  }

  private databaseDate(value: string): Date {
    return new Date(`${value}T00:00:00.000Z`);
  }

  private isoDate(value: Date): string {
    return value.toISOString().slice(0, 10);
  }

  private isUuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    );
  }

  private notFound(): NotFoundException {
    return new NotFoundException({
      code: "ACCOMMODATION_BOOKING_NOT_FOUND",
      message: "Reservation was not found.",
    });
  }
}
