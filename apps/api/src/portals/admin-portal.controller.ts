import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import {
  VerificationEntityType,
  VerificationStatus,
  SupportTicketStatus,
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
import { AuthService } from "../auth/auth.service.js";
import { requirePlatformAdmin } from "../auth/staff-access.js";
import { UuidParamPipe } from "../common/uuid.pipe.js";
import { PrismaService } from "../database/prisma.service.js";

interface AdminRequest extends Request {
  user: AuthenticatedPrincipal;
}

@ApiTags("Platform administration")
@ApiBearerAuth()
@Controller("admin")
export class AdminPortalController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  @Get("dashboard")
  @ApiOperation({ summary: "Read platform operations counts" })
  async dashboard(@Req() request: AdminRequest) {
    requirePlatformAdmin(request.user);
    const [
      users,
      hospitals,
      accommodations,
      pendingVerifications,
      openTickets,
    ] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.hospital.count(),
      this.prisma.accommodation.count(),
      this.prisma.verificationApplication.count({
        where: { status: VerificationStatus.PENDING },
      }),
      this.prisma.supportTicket.count({
        where: { status: { in: ["OPEN", "IN_PROGRESS", "WAITING"] } },
      }),
    ]);
    return {
      users,
      hospitals,
      accommodations,
      pendingVerifications,
      openTickets,
      dataSource: "postgresql",
      isDemo: false,
    };
  }

  @Get("support-tickets")
  @ApiOperation({ summary: "List support tickets for authorized platform administrators" })
  async supportTickets(@Req() request: AdminRequest) {
    requirePlatformAdmin(request.user);
    const tickets = await this.prisma.supportTicket.findMany({
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        user: { select: { email: true, profile: { select: { fullName: true } } } },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { body: true, createdAt: true },
        },
      },
    });
    return {
      items: tickets.map((ticket) => ({
        id: ticket.id,
        subject: ticket.subject,
        status: ticket.status,
        traveler: ticket.user.profile?.fullName ?? "Traveler",
        email: ticket.user.email,
        message: ticket.messages[0]?.body ?? "",
        updatedAt: ticket.updatedAt.toISOString(),
      })),
    };
  }

  @Patch("support-tickets/:ticketId")
  @ApiOperation({ summary: "Update a support ticket status" })
  async updateSupportTicket(
    @Req() request: AdminRequest,
    @Param("ticketId", UuidParamPipe) ticketId: string,
    @Body() input: unknown,
  ) {
    requirePlatformAdmin(request.user);
    const body = this.asObject(input);
    if (
      Object.keys(body).some((key) => key !== "status") ||
      !Object.values(SupportTicketStatus).includes(body.status as SupportTicketStatus)
    ) {
      throw this.invalid("support ticket status");
    }
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.supportTicket.findUnique({ where: { id: ticketId } });
      if (!current) throw this.notFound("Support ticket");
      const status = body.status as SupportTicketStatus;
      const updated = await tx.supportTicket.update({
        where: { id: ticketId },
        data: { status },
        select: { id: true, status: true, updatedAt: true },
      });
      await tx.accessAuditLog.create({
        data: {
          actorId: request.user.id,
          resourceType: "support_ticket",
          resourceId: ticketId,
          action: "UPDATE_SUPPORT_TICKET_STATUS",
          metadata: { from: current.status, to: status },
        },
      });
      return { ...updated, updatedAt: updated.updatedAt.toISOString() };
    });
  }

  @Get("organizations")
  @ApiOperation({ summary: "List registered hospital and accommodation organizations" })
  async organizations(@Req() request: AdminRequest) {
    requirePlatformAdmin(request.user);
    const [hospitals, accommodations] = await this.prisma.$transaction([
      this.prisma.hospital.findMany({
        select: { id: true, name: true, city: true, country: true, verificationStatus: true },
        orderBy: { name: "asc" },
      }),
      this.prisma.accommodation.findMany({
        select: { id: true, name: true, city: true, country: true, verificationStatus: true },
        orderBy: { name: "asc" },
      }),
    ]);
    return { hospitals, accommodations, dataSource: "postgresql" };
  }

  @Post("organizations/hospitals")
  @ApiOperation({ summary: "Register a hospital and open a verification review" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["name", "address", "city", "country"],
      additionalProperties: false,
      properties: {
        name: { type: "string", maxLength: 200 },
        address: { type: "string", maxLength: 500 },
        city: { type: "string", maxLength: 100 },
        country: { type: "string", maxLength: 100 },
        phone: { type: "string", maxLength: 32, nullable: true },
        email: { type: "string", format: "email", nullable: true },
      },
    },
  })
  async createHospital(@Req() request: AdminRequest, @Body() input: unknown) {
    requirePlatformAdmin(request.user);
    const body = this.asObject(input);
    const allowed = ["name", "address", "city", "country", "phone", "email"];
    if (Object.keys(body).some((key) => !allowed.includes(key))) {
      throw this.invalid("hospital");
    }
    const name = this.text(body.name, "name", 200);
    const address = this.text(body.address, "address", 500);
    const city = this.text(body.city, "city", 100);
    const country = this.text(body.country, "country", 100);
    const phone = body.phone === undefined || body.phone === null
      ? null
      : this.text(body.phone, "phone", 32);
    const email = body.email === undefined || body.email === null
      ? null
      : this.email(body.email);
    return this.prisma.$transaction(async (tx) => {
      const hospital = await tx.hospital.create({
        data: { name, address, city, country, phone, email },
        select: { id: true, name: true, city: true, country: true, verificationStatus: true },
      });
      const application = await tx.verificationApplication.create({
        data: {
          entityType: VerificationEntityType.HOSPITAL,
          hospitalId: hospital.id,
          submittedById: request.user.id,
          submittedData: { name, address, city, country, phone, email },
        },
        select: { id: true, status: true },
      });
      await tx.accessAuditLog.create({
        data: {
          actorId: request.user.id,
          resourceType: "hospital",
          resourceId: hospital.id,
          action: "REGISTER_HOSPITAL",
          metadata: { verificationApplicationId: application.id },
        },
      });
      return { ...hospital, verificationApplication: application };
    });
  }

  @Post("organizations/accommodations")
  @ApiOperation({ summary: "Register an accommodation and open a verification review" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["name", "address", "city", "country"],
      additionalProperties: false,
      properties: {
        name: { type: "string", maxLength: 200 },
        category: { type: "string", maxLength: 50 },
        description: { type: "string", maxLength: 2000, nullable: true },
        address: { type: "string", maxLength: 500 },
        city: { type: "string", maxLength: 100 },
        country: { type: "string", maxLength: 100 },
        phone: { type: "string", maxLength: 32, nullable: true },
      },
    },
  })
  async createAccommodation(@Req() request: AdminRequest, @Body() input: unknown) {
    requirePlatformAdmin(request.user);
    const body = this.asObject(input);
    const allowed = ["name", "category", "description", "address", "city", "country", "phone"];
    if (Object.keys(body).some((key) => !allowed.includes(key))) {
      throw this.invalid("accommodation");
    }
    const name = this.text(body.name, "name", 200);
    const category = body.category === undefined
      ? "hotel"
      : this.text(body.category, "category", 50);
    const description = body.description === undefined || body.description === null
      ? null
      : this.text(body.description, "description", 2000);
    const address = this.text(body.address, "address", 500);
    const city = this.text(body.city, "city", 100);
    const country = this.text(body.country, "country", 100);
    const phone = body.phone === undefined || body.phone === null
      ? null
      : this.text(body.phone, "phone", 32);
    return this.prisma.$transaction(async (tx) => {
      const accommodation = await tx.accommodation.create({
        data: { name, category, description, address, city, country, phone },
        select: { id: true, name: true, city: true, country: true, verificationStatus: true },
      });
      const application = await tx.verificationApplication.create({
        data: {
          entityType: VerificationEntityType.ACCOMMODATION,
          accommodationId: accommodation.id,
          submittedById: request.user.id,
          submittedData: { name, category, description, address, city, country, phone },
        },
        select: { id: true, status: true },
      });
      await tx.accessAuditLog.create({
        data: {
          actorId: request.user.id,
          resourceType: "accommodation",
          resourceId: accommodation.id,
          action: "REGISTER_ACCOMMODATION",
          metadata: { verificationApplicationId: application.id },
        },
      });
      return { ...accommodation, verificationApplication: application };
    });
  }

  @Get("audit")
  @ApiOperation({ summary: "Read paginated security and access audit metadata" })
  @ApiQuery({ name: "page", required: false, schema: { type: "integer", minimum: 1 } })
  @ApiQuery({
    name: "limit",
    required: false,
    schema: { type: "integer", minimum: 1, maximum: 100 },
  })
  async audit(
    @Req() request: AdminRequest,
    @Query("page") pageText?: string,
    @Query("limit") limitText?: string,
  ) {
    requirePlatformAdmin(request.user);
    const page = this.positiveInteger(pageText, 1, 100000);
    const limit = this.positiveInteger(limitText, 50, 100);
    const [total, logs] = await this.prisma.$transaction([
      this.prisma.accessAuditLog.count(),
      this.prisma.accessAuditLog.findMany({
        include: {
          actor: {
            select: { email: true, profile: { select: { fullName: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      items: logs.map((log) => ({
        id: log.id,
        actor: log.actor?.profile?.fullName ?? log.actor?.email ?? "System",
        resourceType: log.resourceType,
        resourceId: log.resourceId,
        action: log.action,
        metadata: log.metadata,
        createdAt: log.createdAt.toISOString(),
      })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  @Get("verification-applications")
  @ApiOperation({ summary: "List hospital and accommodation verification applications" })
  async verificationApplications(@Req() request: AdminRequest) {
    requirePlatformAdmin(request.user);
    const applications =
      await this.prisma.verificationApplication.findMany({
        include: {
          hospital: { select: { id: true, name: true, city: true, country: true, verificationStatus: true } },
          accommodation: { select: { id: true, name: true, city: true, country: true, verificationStatus: true } },
        },
        orderBy: { submittedAt: "desc" },
        take: 100,
      });
    return {
      items: applications.map((application) => ({
        id: application.id,
        entityType: application.entityType,
        status: application.status,
        submittedData: application.submittedData,
        reviewerNotes: application.reviewerNotes,
        submittedAt: application.submittedAt.toISOString(),
        reviewedAt: application.reviewedAt?.toISOString() ?? null,
        hospital: application.hospital,
        accommodation: application.accommodation,
      })),
    };
  }

  @Patch("verification-applications/:applicationId")
  @ApiOperation({ summary: "Review an organization verification application" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["status"],
      additionalProperties: false,
      properties: {
        status: { type: "string", enum: ["VERIFIED", "REJECTED"] },
        reviewerNotes: { type: "string", maxLength: 2000 },
      },
    },
  })
  async reviewVerification(
    @Req() request: AdminRequest,
    @Param("applicationId", UuidParamPipe) applicationId: string,
    @Body() input: unknown,
  ) {
    requirePlatformAdmin(request.user);
    const body = this.asObject(input);
    if (
      Object.keys(body).some((key) => !["status", "reviewerNotes"].includes(key)) ||
      (body.status !== "VERIFIED" && body.status !== "REJECTED")
    ) {
      throw this.invalid("verification review");
    }
    const reviewerNotes =
      body.reviewerNotes === undefined
        ? null
        : this.text(body.reviewerNotes, "reviewerNotes", 2000);
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.verificationApplication.findUnique({
        where: { id: applicationId },
      });
      if (!current) throw this.notFound("Verification application");
      if (current.status !== VerificationStatus.PENDING) {
        throw this.invalid("verification application status");
      }
      const status = body.status as VerificationStatus;
      if (
        current.entityType === VerificationEntityType.HOSPITAL &&
        current.hospitalId
      ) {
        await tx.hospital.update({
          where: { id: current.hospitalId },
          data: { verificationStatus: status },
        });
      } else if (
        current.entityType === VerificationEntityType.ACCOMMODATION &&
        current.accommodationId
      ) {
        await tx.accommodation.update({
          where: { id: current.accommodationId },
          data: { verificationStatus: status },
        });
      } else {
        throw this.invalid("verification target");
      }
      await tx.verificationApplication.update({
        where: { id: current.id },
        data: {
          status,
          reviewerNotes,
          reviewedAt: new Date(),
        },
      });
      await tx.accessAuditLog.create({
        data: {
          actorId: request.user.id,
          resourceType: "verification_application",
          resourceId: current.id,
          action: "REVIEW_PROVIDER_VERIFICATION",
          metadata: {
            entityType: current.entityType,
            status,
          },
        },
      });
      return { id: current.id, status };
    });
  }

  @Post("staff")
  @ApiOperation({ summary: "Create a staff login scoped to one hospital or property" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["email", "password", "role"],
      additionalProperties: false,
      properties: {
        email: { type: "string", format: "email" },
        password: { type: "string", minLength: 12, maxLength: 128 },
        role: { type: "string", enum: ["ADMIN", "MANAGER", "CLINICIAN", "STAFF"] },
        hospitalId: { type: "string", format: "uuid" },
        accommodationId: { type: "string", format: "uuid" },
      },
    },
  })
  createStaff(@Req() request: AdminRequest, @Body() input: unknown) {
    requirePlatformAdmin(request.user);
    return this.auth.createStaffAccount(request.user.id, input);
  }

  @Get("staff")
  @ApiOperation({ summary: "List hospital and property staff logins" })
  listStaff(@Req() request: AdminRequest) {
    requirePlatformAdmin(request.user);
    return this.auth.listStaff();
  }

  @Delete("staff/:membershipId")
  @ApiOperation({ summary: "Remove a staff login and sign the person out everywhere" })
  removeStaff(@Req() request: AdminRequest, @Param("membershipId", UuidParamPipe) membershipId: string) {
    requirePlatformAdmin(request.user);
    return this.auth.removeStaff(request.user.id, membershipId);
  }

  private positiveInteger(
    value: string | undefined,
    fallback: number,
    maximum: number,
  ) {
    if (value === undefined) return fallback;
    if (!/^\d+$/.test(value)) throw this.invalid("pagination");
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
      throw this.invalid("pagination");
    }
    return parsed;
  }

  private text(value: unknown, field: string, maximum: number): string {
    if (
      typeof value !== "string" ||
      value.trim().length === 0 ||
      value.length > maximum
    ) {
      throw this.invalid(field);
    }
    return value.trim();
  }

  private email(value: unknown) {
    if (
      typeof value !== "string" ||
      value.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    ) {
      throw this.invalid("email");
    }
    return value.trim().toLowerCase();
  }

  private asObject(input: unknown): Record<string, unknown> {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw this.invalid("request");
    }
    return input as Record<string, unknown>;
  }

  private invalid(field: string): BadRequestException {
    return new BadRequestException({
      code: "VALIDATION_ERROR",
      message: `The ${field} value is invalid.`,
    });
  }

  private notFound(resource: string): NotFoundException {
    return new NotFoundException({
      code: "NOT_FOUND",
      message: `${resource} was not found.`,
    });
  }
}
