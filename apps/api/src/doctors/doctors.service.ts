import { Injectable, HttpStatus } from "@nestjs/common";
import { Prisma, SlotStatus } from "@prisma/client";
import { apiError } from "../appointments/api-error.js";
import { PrismaService } from "../database/prisma.service.js";

const DEMO_TIME_ZONE = "Asia/Kolkata";

@Injectable()
export class DoctorsService {
  constructor(private readonly prisma: PrismaService) {}

  async listSpecialties(filters: { q?: string; page: number; limit: number }) {
    const query = filters.q?.trim();
    const where: Prisma.SpecialtyWhereInput = {
      doctors: {
        some: {
          status: "VERIFIED",
          isListed: true,
          hospital: {
            country: { equals: "India", mode: "insensitive" },
            verificationStatus: "VERIFIED",
          },
        },
      },
      ...(query ? { name: { contains: query, mode: "insensitive" } } : {}),
    };
    const [total, specialties] = await this.prisma.$transaction([
      this.prisma.specialty.count({ where }),
      this.prisma.specialty.findMany({
        where,
        orderBy: { name: "asc" },
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
    ]);
    return {
      items: specialties.map(({ id, name, description }) => ({
        id,
        name,
        description,
      })),
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
      dataSource: "postgresql",
      isDemo: false,
    };
  }

  async search(filters: {
    q?: string;
    specialtyId?: string;
    hospitalId?: string;
    city?: string;
    page: number;
    limit: number;
  }) {
    const query = filters.q?.trim();
    const where: Prisma.DoctorWhereInput = {
      status: "VERIFIED",
      isListed: true,
      hospital: {
        country: { equals: "India", mode: "insensitive" },
        verificationStatus: "VERIFIED",
        ...(filters.city ? { city: { equals: filters.city.trim(), mode: "insensitive" } } : {}),
      },
      ...(filters.specialtyId ? { specialtyId: filters.specialtyId } : {}),
      ...(filters.hospitalId ? { hospitalId: filters.hospitalId } : {}),
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              {
                specialty: {
                  is: { name: { contains: query, mode: "insensitive" } },
                },
              },
              {
                hospital: {
                  city: { contains: query, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    };
    const [total, doctors] = await this.prisma.$transaction([
      this.prisma.doctor.count({ where }),
      this.prisma.doctor.findMany({
        where,
        include: {
          hospital: { select: { id: true, name: true, city: true, isSample: true } },
          specialty: { select: { id: true, name: true } },
        },
        orderBy: { name: "asc" },
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
    ]);
    return {
      items: doctors.map((doctor) => this.publicDoctor(doctor)),
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
      dataSource: "postgresql",
      isDemo: false,
    };
  }

  async getById(doctorId: string) {
    const doctor = await this.prisma.doctor.findFirst({
      where: {
        id: doctorId,
        status: "VERIFIED",
        isListed: true,
        hospital: {
          country: { equals: "India", mode: "insensitive" },
          verificationStatus: "VERIFIED",
        },
      },
      include: {
        hospital: { select: { id: true, name: true, city: true, isSample: true } },
        specialty: { select: { id: true, name: true } },
      },
    });
    if (!doctor) {
      throw apiError(HttpStatus.NOT_FOUND, "DOCTOR_NOT_FOUND", "Doctor not found.");
    }
    return {
      ...this.publicDoctor(doctor),
      qualifications: doctor.qualifications,
      biography: doctor.biography,
      languages: doctor.languages,
      consultationType: doctor.consultationType,
      consultationFee: doctor.consultationFee?.toString() ?? null,
    };
  }

  async getSlots(doctorId: string, date: string, page = 1, limit = 20) {
    this.validateDate(date);
    const isSample = await this.requireDoctor(doctorId);
    const startsAt = new Date(`${date}T00:00:00+05:30`);
    const endsAt = new Date(startsAt.getTime() + 24 * 60 * 60 * 1000);
    const where = {
      doctorId,
      startsAt: { gte: startsAt, lt: endsAt },
      status: { in: [SlotStatus.AVAILABLE, SlotStatus.BOOKED] },
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.appointmentSlot.count({ where }),
      this.prisma.appointmentSlot.findMany({
        where,
        orderBy: { startsAt: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: DEMO_TIME_ZONE,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    return {
      items: rows.map((slot) => ({
        id: slot.id,
        doctorId,
        date,
        startTime: formatter.format(slot.startsAt),
        endTime: formatter.format(slot.endsAt),
        available: slot.status === "AVAILABLE" && slot.startsAt > new Date(),
        timezone: slot.timezone,
        source: "postgresql" as const,
      })),
      date,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      source: "postgresql" as const,
      freshness: new Date().toISOString(),
      note: isSample
        ? "Sample times only."
        : "Times are set by the hospital. A request is confirmed only when the hospital accepts it.",
      isDemo: isSample,
    };
  }

  private async requireDoctor(doctorId: string): Promise<boolean> {
    const exists = await this.prisma.doctor.findFirst({
      where: {
        id: doctorId,
        status: "VERIFIED",
        isListed: true,
        hospital: {
          country: { equals: "India", mode: "insensitive" },
          verificationStatus: "VERIFIED",
        },
      },
      select: { hospital: { select: { isSample: true } } },
    });
    if (!exists) {
      throw apiError(HttpStatus.NOT_FOUND, "DOCTOR_NOT_FOUND", "Doctor not found.");
    }
    return exists.hospital.isSample;
  }

  private validateDate(date: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw apiError(
        HttpStatus.BAD_REQUEST,
        "INVALID_DATE",
        "Date must use YYYY-MM-DD format.",
      );
    }
    const parsed = new Date(`${date}T00:00:00.000Z`);
    if (
      Number.isNaN(parsed.valueOf()) ||
      parsed.toISOString().slice(0, 10) !== date
    ) {
      throw apiError(
        HttpStatus.BAD_REQUEST,
        "INVALID_DATE",
        "Date must be a valid calendar date.",
      );
    }
  }

  private publicDoctor(doctor: {
    id: string;
    name: string;
    hospitalId: string;
    specialtyId: string | null;
    qualifications: string | null;
    status: string;
    hospital: { id: string; name: string; city: string; isSample: boolean };
    specialty: { id: string; name: string } | null;
  }) {
    return {
      id: doctor.id,
      name: doctor.name,
      hospitalId: doctor.hospitalId,
      hospital: doctor.hospital,
      specialtyId: doctor.specialtyId,
      specialty: doctor.specialty,
      qualifications: doctor.qualifications,
      status: doctor.status,
      source: "postgresql" as const,
      isDemo: doctor.hospital.isSample,
    };
  }
}
