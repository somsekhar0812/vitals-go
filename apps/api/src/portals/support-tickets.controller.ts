import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
} from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import type { AuthenticatedPrincipal } from "../auth/auth.guard.js";
import { UuidParamPipe } from "../common/uuid.pipe.js";
import { PrismaService } from "../database/prisma.service.js";

interface AuthenticatedRequest extends Request {
  user: AuthenticatedPrincipal;
}

@ApiTags("Support tickets")
@ApiBearerAuth()
@Controller("support-tickets")
export class SupportTicketsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  @ApiOperation({ summary: "Create a support ticket for the authenticated traveler" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["subject", "message"],
      additionalProperties: false,
      properties: {
        subject: { type: "string", minLength: 3, maxLength: 160 },
        message: { type: "string", minLength: 1, maxLength: 5000 },
      },
    },
  })
  async create(@Req() request: AuthenticatedRequest, @Body() input: unknown) {
    const body = this.asObject(input);
    if (Object.keys(body).some((key) => key !== "subject" && key !== "message")) {
      throw this.invalid();
    }
    const subject = this.requiredText(body.subject, "subject", 160, 3);
    const message = this.requiredText(body.message, "message", 5000, 1);
    const ticket = await this.prisma.$transaction(async (tx) => {
      const created = await tx.supportTicket.create({
        data: { userId: request.user.id, subject },
        select: { id: true, subject: true, status: true, createdAt: true },
      });
      await tx.supportTicketMessage.create({
        data: { ticketId: created.id, authorId: request.user.id, body: message },
      });
      await tx.accessAuditLog.create({
        data: {
          actorId: request.user.id,
          resourceType: "support_ticket",
          resourceId: created.id,
          action: "CREATE_SUPPORT_TICKET",
        },
      });
      return created;
    });
    return { ...ticket, createdAt: ticket.createdAt.toISOString() };
  }

  @Get("me")
  @ApiOperation({ summary: "List support tickets belonging to the authenticated user" })
  async listMine(@Req() request: AuthenticatedRequest) {
    const tickets = await this.prisma.supportTicket.findMany({
      where: { userId: request.user.id },
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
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
        latestMessage: ticket.messages[0]?.body ?? "",
        updatedAt: ticket.updatedAt.toISOString(),
      })),
    };
  }

  @Get(":ticketId")
  @ApiOperation({ summary: "Read a support ticket owned by the authenticated user" })
  async getMine(
    @Req() request: AuthenticatedRequest,
    @Param("ticketId", UuidParamPipe) ticketId: string,
  ) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id: ticketId, userId: request.user.id },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!ticket) {
      throw new NotFoundException({
        code: "SUPPORT_TICKET_NOT_FOUND",
        message: "Support ticket not found.",
      });
    }
    return {
      id: ticket.id,
      subject: ticket.subject,
      status: ticket.status,
      messages: ticket.messages.map((message) => ({
        body: message.body,
        createdAt: message.createdAt.toISOString(),
        isStaffReply: message.authorId !== request.user.id,
      })),
    };
  }

  private asObject(input: unknown): Record<string, unknown> {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw this.invalid();
    }
    return input as Record<string, unknown>;
  }

  private requiredText(value: unknown, field: string, maximum: number, minimum: number): string {
    if (typeof value !== "string" || value.trim().length < minimum || value.length > maximum) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: `The ${field} value is invalid.`,
      });
    }
    return value.trim();
  }

  private invalid(): BadRequestException {
    return new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "The support ticket request is invalid.",
    });
  }
}
