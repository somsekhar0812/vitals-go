import { Injectable, HttpStatus } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { apiError } from "../appointments/api-error.js";
import { PrismaService } from "../database/prisma.service.js";

@Injectable()
export class HospitalsService {
  constructor(private readonly prisma: PrismaService) {}

  async search(filters: {
    city?: string;
    specialtyId?: string;
    q?: string;
    page: number;
    limit: number;
  }) {
    const query = filters.q?.trim();
    const where: Prisma.HospitalWhereInput = {
      country: { equals: "India", mode: "insensitive" },
      verificationStatus: "VERIFIED",
      ...(filters.city
        ? { city: { equals: filters.city.trim(), mode: "insensitive" } }
        : {}),
      ...(filters.specialtyId
        ? { services: { some: { specialtyId: filters.specialtyId } } }
        : {}),
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { city: { contains: query, mode: "insensitive" } },
              {
                services: {
                  some: {
                    name: { contains: query, mode: "insensitive" },
                  },
                },
              },
            ],
          }
        : {}),
    };
    const [total, hospitals] = await this.prisma.$transaction([
      this.prisma.hospital.count({ where }),
      this.prisma.hospital.findMany({
        where,
        include: { services: { include: { specialty: true } } },
        orderBy: { name: "asc" },
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
    ]);
    return {
      items: hospitals.map((hospital) => ({
        id: hospital.id,
        name: hospital.name,
        city: hospital.city,
        address: hospital.address,
        specialties: [
          ...new Set(
            hospital.services
              .map((service) => service.specialty?.name)
              .filter((name): name is string => Boolean(name)),
          ),
        ],
        source: "postgresql" as const,
        isDemo: hospital.isSample,
      })),
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
      dataSource: "postgresql",
      isDemo: false,
    };
  }

  async getById(hospitalId: string) {
    const hospital = await this.prisma.hospital.findFirst({
      where: {
        id: hospitalId,
        country: { equals: "India", mode: "insensitive" },
        verificationStatus: "VERIFIED",
      },
      include: { services: { include: { specialty: true } } },
    });
    if (!hospital) {
      throw apiError(
        HttpStatus.NOT_FOUND,
        "HOSPITAL_NOT_FOUND",
        "Hospital not found.",
      );
    }
    return {
      id: hospital.id,
      name: hospital.name,
      city: hospital.city,
      address: hospital.address,
      phone: hospital.phone,
      email: hospital.email,
      operatingHours: hospital.operatingHours,
      facilities: hospital.facilities,
      verificationStatus: hospital.verificationStatus,
      updatedAt: hospital.updatedAt,
      specialties: [
        ...new Set(
          hospital.services
            .map((service) => service.specialty?.name)
            .filter((name): name is string => Boolean(name)),
        ),
      ],
      source: "postgresql" as const,
      isDemo: hospital.isSample,
    };
  }

  async listDoctors(hospitalId: string, page: number, limit: number) {
    await this.requireHospital(hospitalId);
    const where = { hospitalId, status: "VERIFIED" as const, isListed: true };
    const [total, doctors] = await this.prisma.$transaction([
      this.prisma.doctor.count({ where }),
      this.prisma.doctor.findMany({
        where,
        include: { specialty: true },
        orderBy: { name: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      items: doctors.map((doctor) => ({
        id: doctor.id,
        name: doctor.name,
        specialtyId: doctor.specialtyId,
        specialty: doctor.specialty?.name ?? null,
        qualifications: doctor.qualifications,
        source: "postgresql" as const,
      })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      source: "postgresql" as const,
      isDemo: false,
    };
  }

  async listServices(hospitalId: string, page: number, limit: number) {
    await this.requireHospital(hospitalId);
    const where = { hospitalId };
    const [total, services] = await this.prisma.$transaction([
      this.prisma.hospitalService.count({ where }),
      this.prisma.hospitalService.findMany({
        where,
        orderBy: { name: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      items: services.map(({ id, name, specialtyId, description }) => ({
        id,
        name,
        specialtyId,
        description,
      })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      source: "postgresql" as const,
      note: "Services listed by the hospital. Ask the hospital to confirm details.",
    };
  }

  private async requireHospital(hospitalId: string): Promise<void> {
    const exists = await this.prisma.hospital.findFirst({
      where: {
        id: hospitalId,
        country: { equals: "India", mode: "insensitive" },
        verificationStatus: "VERIFIED",
      },
      select: { id: true },
    });
    if (!exists) {
      throw apiError(
        HttpStatus.NOT_FOUND,
        "HOSPITAL_NOT_FOUND",
        "Hospital not found.",
      );
    }
  }
}
