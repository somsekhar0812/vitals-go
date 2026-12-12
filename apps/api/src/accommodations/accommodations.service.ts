import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type {
  AccommodationAvailabilityQueryDto,
  SearchAccommodationsQueryDto,
} from "./accommodations.dto.js";
import {
  validateGuestCount,
  validateStayDates,
} from "./accommodation.validation.js";
import type {
  DemoAccommodation,
  DemoAvailability,
} from "./accommodation.types.js";
import { PrismaService } from "../database/prisma.service.js";

const propertyInclude = {
  roomTypes: {
    include: {
      inventory: { orderBy: { date: "asc" as const }, take: 1 },
      rates: { orderBy: { startsOn: "desc" as const }, take: 1 },
    },
  },
} satisfies Prisma.AccommodationInclude;

type PropertyRecord = Prisma.AccommodationGetPayload<{
  include: typeof propertyInclude;
}>;

@Injectable()
export class AccommodationsService {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: SearchAccommodationsQueryDto) {
    if (query.guests !== undefined) {
      validateGuestCount(query.guests);
    }
    if ((query.checkIn && !query.checkOut) || (!query.checkIn && query.checkOut)) {
      throw new BadRequestException({
        code: "INVALID_STAY_DATES",
        message: "Provide both check-in and check-out dates.",
      });
    }
    if (query.checkIn && query.checkOut) {
      validateStayDates(query.checkIn, query.checkOut);
    }

    const searchText = query.q?.trim();
    const where: Prisma.AccommodationWhereInput = {
      country: { equals: "India", mode: "insensitive" },
      verificationStatus: "VERIFIED",
      ...(query.destination
        ? {
            city: {
              contains: query.destination.trim(),
              mode: "insensitive",
            },
          }
        : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.guests
        ? { roomTypes: { some: { capacity: { gte: query.guests } } } }
        : {}),
      ...(searchText
        ? {
            OR: [
              { name: { contains: searchText, mode: "insensitive" } },
              { city: { contains: searchText, mode: "insensitive" } },
              {
                description: {
                  contains: searchText,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    };
    const [total, properties] = await this.prisma.$transaction([
      this.prisma.accommodation.count({ where }),
      this.prisma.accommodation.findMany({
        where,
        include: propertyInclude,
        orderBy: { name: "asc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);
    return {
      items: properties.map((property) => this.asSearchResult(property)),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
      dataSource: "synthetic_demo",
      isDemo: true,
      message:
        "Listings, inventory, and indicative prices are synthetic demo data, not live offers.",
    };
  }

  async getById(propertyId: string) {
    return this.asSearchResult(await this.requireProperty(propertyId));
  }

  async getAvailability(
    propertyId: string,
    query: AccommodationAvailabilityQueryDto,
  ): Promise<DemoAvailability> {
    const property = await this.requireProperty(propertyId);
    validateStayDates(query.checkIn, query.checkOut);
    validateGuestCount(query.guests);
    const nights = this.nights(query.checkIn, query.checkOut);

    const inventory = await this.prisma.roomInventory.findMany({
      where: {
        roomType: { propertyId },
        date: {
          gte: this.databaseDate(query.checkIn),
          lt: this.databaseDate(query.checkOut),
        },
      },
      select: { availableCount: true, date: true },
      orderBy: { date: "asc" },
    });
    const isEveryNightCovered =
      inventory.length >= nights &&
      inventory.slice(0, nights).every((entry) => entry.availableCount > 0);
    const totalRooms =
      inventory.length > 0
        ? Math.min(...inventory.map((entry) => entry.availableCount))
        : 0;
    const roomCapacity = Math.max(
      ...property.roomTypes.map((room) => room.capacity),
      0,
    );
    if (query.guests > roomCapacity) {
      throw new BadRequestException({
        code: "GUEST_CAPACITY_EXCEEDED",
        message: "Guest count exceeds the listed demo room capacity.",
      });
    }
    return {
      propertyId: property.id,
      stay: { checkIn: query.checkIn, checkOut: query.checkOut },
      guests: query.guests,
      status: "demo_only",
      isAuthoritative: false,
      dataSource: "synthetic_demo",
      demoInventory: {
        totalRooms: isEveryNightCovered ? totalRooms : 0,
        requestedRooms: 1,
      },
      indicativePricing: this.price(property),
      taxesAndFees: { state: "not_provided", amount: null },
      policies: {
        cancellation: { state: "not_provided", description: null },
      },
      message:
        "This is synthetic demo inventory only. No real room availability or price has been verified.",
    };
  }

  async requireProperty(propertyId: string): Promise<PropertyRecord> {
    if (!this.isUuid(propertyId)) {
      throw this.notFound();
    }
    const property = await this.prisma.accommodation.findFirst({
      where: {
        id: propertyId,
        country: { equals: "India", mode: "insensitive" },
        verificationStatus: "VERIFIED",
      },
      include: propertyInclude,
    });
    if (!property) throw this.notFound();
    return property;
  }

  private asSearchResult(
    property: PropertyRecord,
  ): DemoAccommodation & { isDemo: true; dataSource: "synthetic_demo"; availabilityStatus: "demo_only" } {
    const room = property.roomTypes[0];
    const inventory = room?.inventory[0]?.availableCount ?? 0;
    const capacity = Math.max(
      ...property.roomTypes.map((item) => item.capacity),
      0,
    );
    return {
      id: property.id,
      name: property.name,
      destination: property.city,
      description: property.description ?? "Demo property listing.",
      category: this.category(property.category),
      maxGuestsPerRoom: capacity,
      demoInventory: { rooms: inventory, source: "synthetic_demo" },
      indicativePricing: this.price(property),
      taxesAndFees: { state: "not_provided", amount: null },
      policies: {
        cancellation: { state: "not_provided", description: null },
      },
      isDemo: true,
      dataSource: "synthetic_demo",
      availabilityStatus: "demo_only",
    };
  }

  private price(property: PropertyRecord): DemoAccommodation["indicativePricing"] {
    const rate = property.roomTypes
      .flatMap((room) => room.rates)
      .sort((left, right) => right.startsOn.getTime() - left.startsOn.getTime())[0];
    return {
      currency: "INR",
      nightlyAmount: rate ? Number(rate.amount) : 0,
      source: "synthetic_demo",
      isQuote: false,
    };
  }

  private category(value: string): DemoAccommodation["category"] {
    if (value === "hotel" || value === "hostel" || value === "guesthouse") {
      return value;
    }
    return "hotel";
  }

  private databaseDate(value: string): Date {
    return new Date(`${value}T00:00:00.000Z`);
  }

  private nights(checkIn: string, checkOut: string): number {
    return (
      (this.databaseDate(checkOut).getTime() -
        this.databaseDate(checkIn).getTime()) /
      (24 * 60 * 60 * 1000)
    );
  }

  private isUuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    );
  }

  private notFound(): NotFoundException {
    return new NotFoundException({
      code: "ACCOMMODATION_NOT_FOUND",
      message: "Accommodation was not found.",
    });
  }
}
