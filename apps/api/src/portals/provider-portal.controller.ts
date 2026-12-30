import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Query,
  Req,
} from "@nestjs/common";
import {
  AppointmentStatus,
  ConsentStatus,
  Prisma,
} from "@prisma/client";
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
  requireHospitalScope,
  requireOrganizationRole,
} from "../auth/staff-access.js";
import { UuidParamPipe } from "../common/uuid.pipe.js";
import { PrismaService } from "../database/prisma.service.js";

interface StaffRequest extends Request {
  user: AuthenticatedPrincipal;
}

const MANAGERS = ["OWNER", "ADMIN", "MANAGER"] as const;
const CLINICAL_STAFF = [
  "OWNER",
  "ADMIN",
  "MANAGER",
  "CLINICIAN",
  "STAFF",
] as const;

@ApiTags("Hospital provider portal")
@ApiBearerAuth()
@Controller("provider")
export class ProviderPortalController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("dashboard")
  @ApiOperation({ summary: "Read the authenticated staff member's hospital dashboard" })
  @ApiQuery({ name: "hospitalId", required: false, type: String })
  async dashboard(
    @Req() request: StaffRequest,
    @Query("hospitalId") requestedId?: string,
  ) {
    const hospitalId = requireHospitalScope(request.user, requestedId);
    const [appointments, doctors, hospital] = await this.prisma.$transaction([
      this.prisma.appointment.findMany({
        where: { hospitalId },
        select: { status: true },
      }),
      this.prisma.doctor.count({ where: { hospitalId } }),
      this.prisma.hospital.findUnique({
        where: { id: hospitalId },
        select: { id: true, name: true, city: true },
      }),
    ]);
    if (!hospital) throw this.notFound("Hospital");
    return {
      hospital,
      doctors,
      appointmentCounts: appointments.reduce<Record<string, number>>(
        (counts, appointment) => {
          const status = appointment.status.toLowerCase();
          counts[status] = (counts[status] ?? 0) + 1;
          return counts;
        },
        {},
      ),
      isDemo: false,
      dataSource: "postgresql",
    };
  }

  @Get("hospital")
  @ApiOperation({ summary: "Read the authenticated staff member's hospital" })
  @ApiQuery({ name: "hospitalId", required: false, type: String })
  async hospital(
    @Req() request: StaffRequest,
    @Query("hospitalId") requestedId?: string,
  ) {
    const hospitalId = requireHospitalScope(request.user, requestedId);
    const hospital = await this.prisma.hospital.findUnique({
      where: { id: hospitalId },
      select: {
        id: true,
        name: true,
        description: true,
        address: true,
        city: true,
        country: true,
        phone: true,
        email: true,
        verificationStatus: true,
        operatingHours: true,
        facilities: true,
      },
    });
    if (!hospital) throw this.notFound("Hospital");
    return { ...hospital, isDemo: false };
  }

  @Patch("hospital")
  @ApiOperation({ summary: "Update permitted fields on the scoped hospital profile" })
  @ApiBody({
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: { type: "string", maxLength: 200 },
        address: { type: "string", maxLength: 500 },
        city: { type: "string", maxLength: 100 },
        phone: { type: "string", maxLength: 32, nullable: true },
        email: { type: "string", format: "email", nullable: true },
      },
    },
  })
  async updateHospital(
    @Req() request: StaffRequest,
    @Body() input: unknown,
    @Query("hospitalId") requestedId?: string,
  ) {
    const hospitalId = requireHospitalScope(request.user, requestedId);
    requireOrganizationRole(request.user, hospitalId, [...MANAGERS]);
    const data = this.hospitalPatch(input);
    if (Object.keys(data).length === 0) {
      throw new BadRequestException({
        code: "EMPTY_UPDATE",
        message: "Provide at least one supported hospital field.",
      });
    }
    return this.prisma.$transaction(async (tx) => {
      const hospital = await tx.hospital.update({
        where: { id: hospitalId },
        data,
        select: {
          id: true,
          name: true,
          address: true,
          city: true,
          phone: true,
          email: true,
          verificationStatus: true,
        },
      });
      await tx.accessAuditLog.create({
        data: {
          actorId: request.user.id,
          resourceType: "hospital",
          resourceId: hospitalId,
          action: "UPDATE_HOSPITAL_PROFILE",
          metadata: { changedFields: Object.keys(data) },
        },
      });
      return { ...hospital, isDemo: false };
    });
  }

  @Get("doctors")
  @ApiOperation({ summary: "List doctors affiliated with the scoped hospital" })
  @ApiQuery({ name: "hospitalId", required: false, type: String })
  async doctors(
    @Req() request: StaffRequest,
    @Query("hospitalId") requestedId?: string,
  ) {
    const hospitalId = requireHospitalScope(request.user, requestedId);
    const doctors = await this.prisma.doctor.findMany({
      where: { hospitalId },
      include: { specialty: { select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    });
    return {
      items: doctors.map((doctor) => ({
        id: doctor.id,
        name: doctor.name,
        qualifications: doctor.qualifications,
        status: doctor.status,
        specialty: doctor.specialty,
      })),
      dataSource: "postgresql",
      isDemo: false,
    };
  }

  @Get("appointments")
  @ApiOperation({ summary: "List appointments for the scoped hospital" })
  @ApiQuery({ name: "hospitalId", required: false, type: String })
  @ApiQuery({ name: "page", required: false, schema: { type: "integer", minimum: 1 } })
  @ApiQuery({
    name: "limit",
    required: false,
    schema: { type: "integer", minimum: 1, maximum: 100 },
  })
  async appointments(
    @Req() request: StaffRequest,
    @Query("hospitalId") requestedId?: string,
    @Query("page") pageText?: string,
    @Query("limit") limitText?: string,
  ) {
    const hospitalId = requireHospitalScope(request.user, requestedId);
    const page = this.positiveInteger(pageText, 1, 100000);
    const limit = this.positiveInteger(limitText, 20, 100);
    const where = { hospitalId };
    const [total, appointments] = await this.prisma.$transaction([
      this.prisma.appointment.count({ where }),
      this.prisma.appointment.findMany({
        where,
        include: {
          slot: true,
          doctor: { select: { name: true } },
          traveler: { select: { profile: { select: { fullName: true } } } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      items: appointments.map((appointment) => ({
        id: appointment.id,
        reference: appointment.reference,
        status: appointment.status.toLowerCase(),
        patientName: appointment.traveler.profile?.fullName ?? "Traveler",
        doctorName: appointment.doctor.name,
        startsAt: appointment.slot?.startsAt.toISOString() ?? null,
        endsAt: appointment.slot?.endsAt.toISOString() ?? null,
        timeZone: appointment.slot?.timezone ?? null,
      })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      isDemo: false,
    };
  }

  @Patch("appointments/:appointmentId/status")
  @ApiOperation({ summary: "Apply a permitted hospital appointment status transition" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["status"],
      additionalProperties: false,
      properties: {
        status: {
          type: "string",
          enum: ["CONFIRMED", "CANCELLED", "COMPLETED", "REJECTED"],
        },
      },
    },
  })
  async updateAppointmentStatus(
    @Req() request: StaffRequest,
    @Param("appointmentId", UuidParamPipe) appointmentId: string,
    @Body() body: unknown,
    @Query("hospitalId") requestedId?: string,
  ) {
    const hospitalId = requireHospitalScope(request.user, requestedId);
    requireOrganizationRole(request.user, hospitalId, [...CLINICAL_STAFF]);
    const status = this.requestedStatus(body);
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.appointment.findFirst({
        where: { id: appointmentId, hospitalId },
        select: { id: true, status: true, slotId: true },
      });
      if (!current) throw this.notFound("Appointment");
      if (!this.canTransition(current.status, status)) {
        throw new ConflictException({
          code: "INVALID_STATUS_TRANSITION",
          message: "This appointment status transition is not allowed.",
        });
      }
      const updated = await tx.appointment.updateMany({
        where: { id: current.id, status: current.status },
        data: { status },
      });
      if (updated.count !== 1) {
        throw new ConflictException({
          code: "APPOINTMENT_CHANGED",
          message: "The appointment changed. Refresh and try again.",
        });
      }
      if (current.slotId && ["CANCELLED", "REJECTED"].includes(status)) {
        await tx.appointmentSlot.updateMany({
          where: { id: current.slotId, status: "BOOKED" },
          data: { status: "AVAILABLE" },
        });
      }
      await tx.appointmentEvent.create({
        data: {
          appointmentId: current.id,
          eventType: status,
          details: { actorId: request.user.id },
        },
      });
      await tx.accessAuditLog.create({
        data: {
          actorId: request.user.id,
          resourceType: "appointment",
          resourceId: current.id,
          action: "UPDATE_APPOINTMENT_STATUS",
          metadata: { from: current.status, to: status },
        },
      });
      return {
        id: current.id,
        status: status.toLowerCase(),
        isDemo: false,
      };
    });
  }

  @Get("record-access")
  @ApiOperation({ summary: "List record metadata shared with this staff account by active consent" })
  @ApiQuery({ name: "hospitalId", required: false, type: String })
  async recordAccess(
    @Req() request: StaffRequest,
    @Query("hospitalId") requestedId?: string,
  ) {
    const hospitalId = requireHospitalScope(request.user, requestedId);
    const now = new Date();
    const grants = await this.prisma.consent.findMany({
      where: {
        recipientId: request.user.id,
        status: ConsentStatus.ACTIVE,
        startsAt: { lte: now },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      include: {
        patient: {
          select: {
            profile: { select: { fullName: true } },
          },
        },
        documents: {
          include: {
            document: {
              select: {
                id: true,
                title: true,
                category: true,
                documentDate: true,
                uploadedAt: true,
                sourceName: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    await this.prisma.accessAuditLog.createMany({
      data: grants.map((grant) => ({
        actorId: request.user.id,
        resourceType: "consent",
        resourceId: grant.id,
        consentId: grant.id,
        action: "READ_CONSENTED_RECORD_METADATA",
        metadata: { hospitalId, documentCount: grant.documents.length },
      })),
    });
    return {
      items: grants.map((grant) => ({
        consentId: grant.id,
        patientName: grant.patient.profile?.fullName ?? "Traveler",
        purpose: grant.purpose,
        expiresAt: grant.expiresAt?.toISOString() ?? null,
        documents: grant.documents.map(({ document }) => ({
          id: document.id,
          title: document.title,
          category: document.category,
          documentDate: document.documentDate?.toISOString().slice(0, 10) ?? null,
          uploadedAt: document.uploadedAt.toISOString(),
          sourceName: document.sourceName,
        })),
      })),
      contentAvailable: false,
      isDemo: false,
    };
  }

  private hospitalPatch(input: unknown): Prisma.HospitalUpdateInput {
    const body = this.asObject(input);
    const allowed = ["name", "address", "city", "phone", "email"];
    if (Object.keys(body).some((key) => !allowed.includes(key))) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "The hospital update contains unsupported fields.",
      });
    }
    const data: Prisma.HospitalUpdateInput = {};
    for (const field of ["name", "address", "city"] as const) {
      if (field in body) {
        const value = body[field];
        if (
          typeof value !== "string" ||
          value.trim().length === 0 ||
          value.length > (field === "address" ? 500 : 200)
        ) {
          throw this.invalidField(field);
        }
        data[field] = value.trim();
      }
    }
    if ("phone" in body) data.phone = this.nullableText(body.phone, "phone", 32);
    if ("email" in body) {
      const email = this.nullableText(body.email, "email", 254);
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw this.invalidField("email");
      }
      data.email = email;
    }
    return data;
  }

  private requestedStatus(input: unknown): AppointmentStatus {
    const body = this.asObject(input);
    if (
      Object.keys(body).length !== 1 ||
      !["CONFIRMED", "CANCELLED", "COMPLETED", "REJECTED"].includes(
        String(body.status),
      )
    ) {
      throw this.invalidField("status");
    }
    return body.status as AppointmentStatus;
  }

  private canTransition(current: AppointmentStatus, next: AppointmentStatus) {
    const transitions: Record<AppointmentStatus, AppointmentStatus[]> = {
      REQUESTED: ["CONFIRMED", "CANCELLED", "REJECTED"],
      CONFIRMED: ["CANCELLED", "COMPLETED"],
      CANCELLED: [],
      COMPLETED: [],
      REJECTED: [],
    };
    return transitions[current].includes(next);
  }

  private positiveInteger(
    value: string | undefined,
    fallback: number,
    maximum: number,
  ) {
    if (value === undefined) return fallback;
    if (!/^\d+$/.test(value)) throw this.invalidField("pagination");
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
      throw this.invalidField("pagination");
    }
    return parsed;
  }

  private nullableText(value: unknown, field: string, maxLength: number) {
    if (value === null || value === "") return null;
    if (
      typeof value !== "string" ||
      value.trim().length === 0 ||
      value.length > maxLength
    ) {
      throw this.invalidField(field);
    }
    return value.trim();
  }

  private asObject(input: unknown): Record<string, unknown> {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw this.invalidField("request");
    }
    return input as Record<string, unknown>;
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
