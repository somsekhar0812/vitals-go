import {
  AccommodationBookingStatus,
  Prisma,
} from "@prisma/client";
import {
  BadRequestException,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Put,
  Query,
  Req,
  Body,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from "@nestjs/swagger";
import type { Request } from "express";
import type { AuthenticatedPrincipal } from "../auth/auth.guard.js";
import {
  requireAccommodationScope,
  requireOrganizationRole,
} from "../auth/staff-access.js";
import { UuidParamPipe } from "../common/uuid.pipe.js";
import { PrismaService } from "../database/prisma.service.js";

interface StaffRequest extends Request {
  user: AuthenticatedPrincipal;
}

const MANAGERS = ["OWNER", "ADMIN", "MANAGER"] as const;
const RESERVATION_STAFF = ["OWNER", "ADMIN", "MANAGER", "STAFF"] as const;

@ApiTags("Property portal")
@ApiBearerAuth()
@Controller("property")
export class PropertyPortalController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("dashboard")
  @ApiOperation({ summary: "Read the authenticated staff member's property dashboard" })
  @ApiQuery({ name: "propertyId", required: false, type: String })
  async dashboard(
    @Req() request: StaffRequest,
    @Query("propertyId") requestedId?: string,
  ) {
    const propertyId = requireAccommodationScope(request.user, requestedId);
    requireOrganizationRole(request.user, propertyId, [...RESERVATION_STAFF]);
    const [property, bookings, rooms] = await this.prisma.$transaction([
      this.prisma.accommodation.findUnique({
        where: { id: propertyId },
        select: { id: true, name: true, city: true, verificationStatus: true },
      }),
      this.prisma.accommodationBooking.findMany({
        where: { propertyId },
        select: { status: true },
      }),
      this.prisma.roomType.count({ where: { propertyId } }),
    ]);
    if (!property) throw this.notFound("Property");
    return {
      property,
      roomTypes: rooms,
      reservationCounts: bookings.reduce<Record<string, number>>(
        (counts, booking) => {
          const status = booking.status.toLowerCase();
          counts[status] = (counts[status] ?? 0) + 1;
          return counts;
        },
        {},
      ),
      isDemo: false,
      dataSource: "postgresql",
    };
  }

  @Get("profile")
  @ApiOperation({ summary: "Read the authenticated staff member's property profile" })
  @ApiQuery({ name: "propertyId", required: false, type: String })
  async profile(
    @Req() request: StaffRequest,
    @Query("propertyId") requestedId?: string,
  ) {
    const propertyId = requireAccommodationScope(request.user, requestedId);
    requireOrganizationRole(request.user, propertyId, [...RESERVATION_STAFF]);
    const property = await this.prisma.accommodation.findUnique({
      where: { id: propertyId },
      select: {
        id: true,
        name: true,
        description: true,
        address: true,
        city: true,
        country: true,
        phone: true,
        verificationStatus: true,
        amenities: true,
      },
    });
    if (!property) throw this.notFound("Property");
    return { ...property, isDemo: false };
  }

  @Patch("profile")
  @ApiOperation({ summary: "Update permitted fields on the scoped property profile" })
  @ApiBody({
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: { type: "string", maxLength: 200 },
        description: { type: "string", maxLength: 2000, nullable: true },
        address: { type: "string", maxLength: 500 },
        city: { type: "string", maxLength: 100 },
        phone: { type: "string", maxLength: 32, nullable: true },
        amenities: { type: "array", items: { type: "string" }, maxItems: 100 },
      },
    },
  })
  async updateProfile(
    @Req() request: StaffRequest,
    @Body() input: unknown,
    @Query("propertyId") requestedId?: string,
  ) {
    const propertyId = requireAccommodationScope(request.user, requestedId);
    requireOrganizationRole(request.user, propertyId, [...MANAGERS]);
    const data = this.profilePatch(input);
    if (Object.keys(data).length === 0) throw this.invalidField("profile");
    return this.prisma.$transaction(async (tx) => {
      const property = await tx.accommodation.update({
        where: { id: propertyId },
        data,
        select: {
          id: true,
          name: true,
          description: true,
          address: true,
          city: true,
          phone: true,
          amenities: true,
          verificationStatus: true,
        },
      });
      await tx.accessAuditLog.create({
        data: {
          actorId: request.user.id,
          resourceType: "accommodation",
          resourceId: propertyId,
          action: "UPDATE_PROPERTY_PROFILE",
          metadata: { changedFields: Object.keys(data) },
        },
      });
      return { ...property, isDemo: false };
    });
  }

  @Get("inventory")
  @ApiOperation({ summary: "List room inventory belonging to the scoped property" })
  @ApiQuery({ name: "propertyId", required: false, type: String })
  @ApiQuery({ name: "from", required: false, schema: { type: "string", format: "date" } })
  @ApiQuery({ name: "to", required: false, schema: { type: "string", format: "date" } })
  async inventory(
    @Req() request: StaffRequest,
    @Query("propertyId") requestedId?: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    const propertyId = requireAccommodationScope(request.user, requestedId);
    requireOrganizationRole(request.user, propertyId, [...RESERVATION_STAFF]);
    const dateRange = this.dateRange(from, to);
    const items = await this.prisma.roomInventory.findMany({
      where: {
        roomType: { propertyId },
        ...(dateRange
          ? { date: { gte: dateRange.from, lte: dateRange.to } }
          : {}),
      },
      include: { roomType: { select: { id: true, name: true, capacity: true } } },
      orderBy: [{ date: "asc" }, { roomTypeId: "asc" }],
    });
    return {
      items: items.map((item) => ({
        id: item.id,
        roomType: item.roomType,
        date: this.isoDate(item.date),
        availableCount: item.availableCount,
      })),
      dataSource: "postgresql",
      isDemo: false,
    };
  }

  @Put("inventory")
  @ApiOperation({ summary: "Update room inventory within the scoped property" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["roomTypeId", "items"],
      additionalProperties: false,
      properties: {
        roomTypeId: { type: "string", format: "uuid" },
        items: {
          type: "array",
          maxItems: 60,
          items: {
            type: "object",
            required: ["date", "availableCount"],
            additionalProperties: false,
            properties: {
              date: { type: "string", format: "date" },
              availableCount: { type: "integer", minimum: 0, maximum: 1000 },
            },
          },
        },
      },
    },
  })
  async updateInventory(
    @Req() request: StaffRequest,
    @Body() input: unknown,
    @Query("propertyId") requestedId?: string,
  ) {
    const propertyId = requireAccommodationScope(request.user, requestedId);
    requireOrganizationRole(request.user, propertyId, [...MANAGERS]);
    const body = this.inventoryRequest(input);
    const room = await this.prisma.roomType.findFirst({
      where: { id: body.roomTypeId, propertyId },
      select: { id: true },
    });
    if (!room) throw this.notFound("Room type");
    await this.prisma.$transaction(async (tx) => {
      for (const item of body.items) {
        await tx.roomInventory.upsert({
          where: {
            roomTypeId_date: {
              roomTypeId: body.roomTypeId,
              date: item.date,
            },
          },
          create: {
            roomTypeId: body.roomTypeId,
            date: item.date,
            availableCount: item.availableCount,
          },
          update: { availableCount: item.availableCount },
        });
      }
      await tx.accessAuditLog.create({
        data: {
          actorId: request.user.id,
          resourceType: "accommodation_inventory",
          resourceId: body.roomTypeId,
          action: "UPDATE_ROOM_INVENTORY",
          metadata: {
            propertyId,
            dates: body.items.map((item) => this.isoDate(item.date)),
          },
        },
      });
    });
    return { success: true, updated: body.items.length, isDemo: false };
  }

  @Get("rates")
  @ApiOperation({ summary: "List rates belonging to the scoped property" })
  @ApiQuery({ name: "propertyId", required: false, type: String })
  async rates(
    @Req() request: StaffRequest,
    @Query("propertyId") requestedId?: string,
  ) {
    const propertyId = requireAccommodationScope(request.user, requestedId);
    requireOrganizationRole(request.user, propertyId, [...RESERVATION_STAFF]);
    const rates = await this.prisma.propertyRate.findMany({
      where: { roomType: { propertyId } },
      include: { roomType: { select: { id: true, name: true } } },
      orderBy: [{ roomTypeId: "asc" }, { startsOn: "desc" }],
    });
    return {
      items: rates.map((rate) => ({
        id: rate.id,
        roomType: rate.roomType,
        startsOn: this.isoDate(rate.startsOn),
        endsOn: this.isoDate(rate.endsOn),
        amount: rate.amount.toString(),
        currency: rate.currency,
        taxIncluded: rate.taxIncluded,
        policy: rate.policy,
      })),
      isDemo: false,
    };
  }

  @Put("rates")
  @ApiOperation({ summary: "Create or update a rate for a room type in the scoped property" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["roomTypeId", "startsOn", "endsOn", "amount", "currency", "taxIncluded"],
      additionalProperties: false,
      properties: {
        id: { type: "string", format: "uuid" },
        roomTypeId: { type: "string", format: "uuid" },
        startsOn: { type: "string", format: "date" },
        endsOn: { type: "string", format: "date" },
        amount: { type: "string", pattern: "^\\d{1,10}(\\.\\d{1,2})?$" },
        currency: { type: "string", pattern: "^[A-Z]{3}$" },
        taxIncluded: { type: "boolean" },
        policy: { type: "object", nullable: true },
      },
    },
  })
  async updateRate(
    @Req() request: StaffRequest,
    @Body() input: unknown,
    @Query("propertyId") requestedId?: string,
  ) {
    const propertyId = requireAccommodationScope(request.user, requestedId);
    requireOrganizationRole(request.user, propertyId, [...MANAGERS]);
    const body = this.rateRequest(input);
    const room = await this.prisma.roomType.findFirst({
      where: { id: body.roomTypeId, propertyId },
      select: { id: true },
    });
    if (!room) throw this.notFound("Room type");
    const saved = await this.prisma.$transaction(async (tx) => {
      if (body.id) {
        const existing = await tx.propertyRate.findFirst({
          where: { id: body.id, roomTypeId: body.roomTypeId },
          select: { id: true },
        });
        if (!existing) throw this.notFound("Rate");
      }
      const overlap = await tx.propertyRate.findFirst({
        where: {
          roomTypeId: body.roomTypeId,
          startsOn: { lte: body.endsOn },
          endsOn: { gte: body.startsOn },
          ...(body.id ? { id: { not: body.id } } : {}),
        },
        select: { id: true },
      });
      if (overlap) {
        throw new ConflictException({
          code: "RATE_DATE_OVERLAP",
          message: "This room type already has a rate for part of that date range.",
        });
      }
      const values = {
        startsOn: body.startsOn,
        endsOn: body.endsOn,
        amount: body.amount,
        currency: body.currency,
        taxIncluded: body.taxIncluded,
        ...(body.policy === undefined
          ? {}
          : {
              policy:
                body.policy === null
                  ? Prisma.JsonNull
                  : (body.policy as Prisma.InputJsonValue),
            }),
      };
      const rate = body.id
        ? await tx.propertyRate.update({
            where: { id: body.id },
            data: values,
            select: { id: true, roomTypeId: true },
          })
        : await tx.propertyRate.create({
            data: { roomTypeId: body.roomTypeId, ...values },
            select: { id: true, roomTypeId: true },
          });
      await tx.accessAuditLog.create({
        data: {
          actorId: request.user.id,
          resourceType: "property_rate",
          resourceId: rate.id,
          action: body.id ? "UPDATE_PROPERTY_RATE" : "CREATE_PROPERTY_RATE",
          metadata: {
            propertyId,
            roomTypeId: rate.roomTypeId,
            startsOn: this.isoDate(body.startsOn),
            endsOn: this.isoDate(body.endsOn),
          },
        },
      });
      return rate;
    });
    return { ...saved, isDemo: false };
  }

  @Get("reservations")
  @ApiOperation({ summary: "List reservations for the scoped property" })
  @ApiQuery({ name: "propertyId", required: false, type: String })
  async reservations(
    @Req() request: StaffRequest,
    @Query("propertyId") requestedId?: string,
  ) {
    const propertyId = requireAccommodationScope(request.user, requestedId);
    requireOrganizationRole(request.user, propertyId, [...RESERVATION_STAFF]);
    const reservations = await this.prisma.accommodationBooking.findMany({
      where: { propertyId },
      include: {
        traveler: { select: { profile: { select: { fullName: true } } } },
        roomType: { select: { name: true } },
      },
      orderBy: { checkIn: "asc" },
    });
    return {
      items: reservations.map((reservation) => ({
        id: reservation.id,
        reference: reservation.reference,
        guestName: reservation.traveler.profile?.fullName ?? "Traveler",
        roomType: reservation.roomType.name,
        checkIn: this.isoDate(reservation.checkIn),
        checkOut: this.isoDate(reservation.checkOut),
        guestCount: reservation.guestCount,
        status: reservation.status.toLowerCase(),
      })),
      isDemo: false,
    };
  }

  @Get("reservations/:reservationId")
  @ApiOperation({ summary: "Read one reservation within the scoped property" })
  @ApiQuery({ name: "propertyId", required: false, type: String })
  async reservation(
    @Req() request: StaffRequest,
    @Param("reservationId", UuidParamPipe) reservationId: string,
    @Query("propertyId") requestedId?: string,
  ) {
    const propertyId = requireAccommodationScope(request.user, requestedId);
    requireOrganizationRole(request.user, propertyId, [...RESERVATION_STAFF]);
    const reservation = await this.prisma.accommodationBooking.findFirst({
      where: { id: reservationId, propertyId },
      include: {
        traveler: { select: { profile: { select: { fullName: true } } } },
        property: { select: { name: true, address: true, city: true } },
        roomType: { select: { name: true } },
      },
    });
    if (!reservation) throw this.notFound("Reservation");
    return {
      id: reservation.id,
      reference: reservation.reference,
      guestName: reservation.traveler.profile?.fullName ?? "Traveler",
      property: reservation.property,
      roomType: reservation.roomType.name,
      checkIn: this.isoDate(reservation.checkIn),
      checkOut: this.isoDate(reservation.checkOut),
      guestCount: reservation.guestCount,
      status: reservation.status.toLowerCase(),
      isDemo: false,
    };
  }

  @Patch("reservations/:reservationId/status")
  @ApiOperation({ summary: "Update a reservation status for the scoped property" })
  @ApiQuery({ name: "propertyId", required: false, type: String })
  async updateReservationStatus(
    @Req() request: StaffRequest,
    @Param("reservationId", UuidParamPipe) reservationId: string,
    @Body() input: unknown,
    @Query("propertyId") requestedId?: string,
  ) {
    const propertyId = requireAccommodationScope(request.user, requestedId);
    requireOrganizationRole(request.user, propertyId, [...RESERVATION_STAFF]);
    const next = this.reservationStatus(input);
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.accommodationBooking.findFirst({
        where: { id: reservationId, propertyId },
        select: {
          id: true,
          status: true,
          roomTypeId: true,
          checkIn: true,
          checkOut: true,
        },
      });
      if (!current) throw this.notFound("Reservation");
      if (!this.canTransition(current.status, next)) {
        throw new ConflictException({
          code: "INVALID_STATUS_TRANSITION",
          message: "This reservation status transition is not allowed.",
        });
      }
      const updated = await tx.accommodationBooking.updateMany({
        where: { id: current.id, status: current.status },
        data: { status: next },
      });
      if (updated.count !== 1) {
        throw new ConflictException({
          code: "RESERVATION_CHANGED",
          message: "The reservation changed. Refresh and try again.",
        });
      }
      if (
        current.status === AccommodationBookingStatus.REQUESTED &&
        next === AccommodationBookingStatus.CONFIRMED
      ) {
        await this.adjustInventory(
          tx,
          current.roomTypeId,
          current.checkIn,
          current.checkOut,
          -1,
        );
      } else if (
        current.status === AccommodationBookingStatus.CONFIRMED &&
        next === AccommodationBookingStatus.CANCELLED
      ) {
        await this.adjustInventory(
          tx,
          current.roomTypeId,
          current.checkIn,
          current.checkOut,
          1,
        );
      }
      await tx.accessAuditLog.create({
        data: {
          actorId: request.user.id,
          resourceType: "accommodation_booking",
          resourceId: current.id,
          action: "UPDATE_RESERVATION_STATUS",
          metadata: { from: current.status, to: next },
        },
      });
      return { id: current.id, status: next.toLowerCase(), isDemo: false };
    });
  }

  private async adjustInventory(
    tx: Prisma.TransactionClient,
    roomTypeId: string,
    checkIn: Date,
    checkOut: Date,
    change: -1 | 1,
  ) {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    for (
      let date = new Date(checkIn);
      date < checkOut;
      date.setUTCDate(date.getUTCDate() + 1)
    ) {
      if (change === 1 && date < today) continue;
      const where = {
        roomTypeId,
        date: new Date(date),
        ...(change === -1 ? { availableCount: { gt: 0 } } : {}),
      };
      const result = await tx.roomInventory.updateMany({
        where,
        data: {
          availableCount:
            change === -1 ? { decrement: 1 } : { increment: 1 },
        },
      });
      if (result.count !== 1) {
        throw new ConflictException({
          code: change === -1 ? "INVENTORY_UNAVAILABLE" : "INVENTORY_CHANGED",
          message:
            change === -1
              ? "The property does not have enough availability for these dates."
              : "The reservation inventory could not be restored. Refresh and contact support.",
        });
      }
    }
  }

  private inventoryRequest(input: unknown) {
    const body = this.asObject(input);
    if (
      Object.keys(body).some((key) => !["roomTypeId", "items"].includes(key)) ||
      !this.isUuid(body.roomTypeId) ||
      !Array.isArray(body.items) ||
      body.items.length < 1 ||
      body.items.length > 60
    ) {
      throw this.invalidField("inventory");
    }
    const items = body.items.map((value) => {
      const item = this.asObject(value);
      if (
        Object.keys(item).some(
          (key) => !["date", "availableCount"].includes(key),
        ) ||
        typeof item.date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(item.date) ||
        !Number.isInteger(item.availableCount) ||
        (item.availableCount as number) < 0 ||
        (item.availableCount as number) > 1000
      ) {
        throw this.invalidField("inventory item");
      }
      const date = new Date(`${item.date}T00:00:00.000Z`);
      if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== item.date) {
        throw this.invalidField("date");
      }
      return {
        date,
        availableCount: item.availableCount as number,
      };
    });
    if (new Set(items.map((item) => item.date.toISOString())).size !== items.length) {
      throw this.invalidField("duplicate inventory date");
    }
    return { roomTypeId: body.roomTypeId, items };
  }

  private profilePatch(input: unknown): Prisma.AccommodationUpdateInput {
    const body = this.asObject(input);
    const allowed = [
      "name",
      "description",
      "address",
      "city",
      "phone",
      "amenities",
    ];
    if (Object.keys(body).some((key) => !allowed.includes(key))) {
      throw this.invalidField("profile");
    }
    const data: Prisma.AccommodationUpdateInput = {};
    for (const [field, maximum] of [
      ["name", 200],
      ["address", 500],
      ["city", 100],
    ] as const) {
      if (field in body) {
        const value = body[field];
        if (
          typeof value !== "string" ||
          value.trim().length === 0 ||
          value.length > maximum
        ) {
          throw this.invalidField(field);
        }
        data[field] = value.trim();
      }
    }
    if ("description" in body) {
      if (body.description === null) data.description = null;
      else if (
        typeof body.description !== "string" ||
        body.description.length > 2000
      ) {
        throw this.invalidField("description");
      } else data.description = body.description.trim();
    }
    if ("phone" in body) {
      if (body.phone === null || body.phone === "") data.phone = null;
      else if (
        typeof body.phone !== "string" ||
        body.phone.length > 32 ||
        !/^\+?[0-9 ()-]{7,32}$/.test(body.phone)
      ) {
        throw this.invalidField("phone");
      } else data.phone = body.phone.trim();
    }
    if ("amenities" in body) {
      if (
        !Array.isArray(body.amenities) ||
        body.amenities.length > 100 ||
        body.amenities.some(
          (value) =>
            typeof value !== "string" ||
            value.trim().length === 0 ||
            value.length > 100,
        )
      ) {
        throw this.invalidField("amenities");
      }
      data.amenities = body.amenities.map((value) => (value as string).trim());
    }
    return data;
  }

  private rateRequest(input: unknown) {
    const body = this.asObject(input);
    const allowed = [
      "id",
      "roomTypeId",
      "startsOn",
      "endsOn",
      "amount",
      "currency",
      "taxIncluded",
      "policy",
    ];
    if (
      Object.keys(body).some((key) => !allowed.includes(key)) ||
      !this.isUuid(body.roomTypeId) ||
      (body.id !== undefined && !this.isUuid(body.id)) ||
      typeof body.startsOn !== "string" ||
      typeof body.endsOn !== "string" ||
      typeof body.amount !== "string" ||
      !/^\d{1,10}(?:\.\d{1,2})?$/.test(body.amount) ||
      typeof body.currency !== "string" ||
      !/^[A-Z]{3}$/.test(body.currency) ||
      typeof body.taxIncluded !== "boolean" ||
      (body.policy !== undefined &&
        body.policy !== null &&
        (typeof body.policy !== "object" || Array.isArray(body.policy)))
    ) {
      throw this.invalidField("rate");
    }
    const startsOn = this.date(body.startsOn);
    const endsOn = this.date(body.endsOn);
    if (startsOn > endsOn) throw this.invalidField("date range");
    return {
      ...(body.id ? { id: body.id } : {}),
      roomTypeId: body.roomTypeId,
      startsOn,
      endsOn,
      amount: body.amount,
      currency: body.currency,
      taxIncluded: body.taxIncluded,
      policy: body.policy,
    };
  }

  private reservationStatus(input: unknown): AccommodationBookingStatus {
    const body = this.asObject(input);
    if (
      Object.keys(body).length !== 1 ||
      !["CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED"].includes(
        String(body.status),
      )
    ) {
      throw this.invalidField("status");
    }
    return body.status as AccommodationBookingStatus;
  }

  private canTransition(
    current: AccommodationBookingStatus,
    next: AccommodationBookingStatus,
  ) {
    const transitions: Record<
      AccommodationBookingStatus,
      AccommodationBookingStatus[]
    > = {
      REQUESTED: ["CONFIRMED", "REJECTED", "CANCELLED"],
      CONFIRMED: ["CANCELLED", "COMPLETED"],
      CANCELLED: [],
      COMPLETED: [],
      REJECTED: [],
    };
    return transitions[current].includes(next);
  }

  private dateRange(from?: string, to?: string) {
    if (!from && !to) return undefined;
    if (!from || !to) throw this.invalidField("date range");
    const start = this.date(from);
    const end = this.date(to);
    if (start > end) throw this.invalidField("date range");
    return { from: start, to: end };
  }

  private date(value: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw this.invalidField("date");
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) {
      throw this.invalidField("date");
    }
    return date;
  }

  private isoDate(value: Date) {
    return value.toISOString().slice(0, 10);
  }

  private isUuid(value: unknown): value is string {
    return typeof value === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
      );
  }

  private asObject(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw this.invalidField("request");
    }
    return value as Record<string, unknown>;
  }

  private invalidField(field: string): BadRequestException {
    return new BadRequestException({
      code: "VALIDATION_ERROR",
      message: `The ${field} field is invalid.`,
    });
  }

  private notFound(resource: string): NotFoundException {
    return new NotFoundException({
      code: "NOT_FOUND",
      message: `${resource} was not found.`,
    });
  }
}
