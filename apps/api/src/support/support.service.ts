import { HttpStatus, Injectable } from "@nestjs/common";
import { apiError } from "../appointments/api-error.js";
import { RateLimiter, SUPPORT_MESSAGES } from "../common/rate-limiter.service.js";
import { PrismaService } from "../database/prisma.service.js";
import { NotificationsService } from "../notifications/notifications.service.js";

const thread = { messages: { orderBy: { createdAt: "asc" as const } } };

/** The conversation inside one support request. */
@Injectable()
export class SupportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly limits: RateLimiter,
  ) {}

  async forTraveler(userId: string, id: string) {
    return this.view(await this.find(id, userId));
  }

  async forAdmin(id: string) {
    return this.view(await this.find(id));
  }

  async travelerReply(userId: string, id: string, input: unknown) {
    const body = this.message(input);
    await this.limits.hit(SUPPORT_MESSAGES, userId);
    await this.find(id, userId);
    await this.add(id, userId, body, "OPEN");
    return this.forTraveler(userId, id);
  }

  async adminReply(adminId: string, id: string, input: unknown) {
    const body = this.message(input);
    const ticket = await this.find(id);
    await this.add(id, adminId, body, "WAITING");
    await this.prisma.accessAuditLog.create({ data: { actorId: adminId, resourceType: "support_ticket", resourceId: id, action: "REPLY_TO_SUPPORT_TICKET" } });
    await this.notifications.supportReplied(ticket.userId, id);
    return this.forAdmin(id);
  }

  private async add(ticketId: string, authorId: string, body: string, status: "OPEN" | "WAITING") {
    await this.prisma.$transaction(async (tx) => {
      const open = await tx.supportTicket.updateMany({ where: { id: ticketId, status: { not: "CLOSED" } }, data: { status } });
      if (open.count !== 1) throw apiError(HttpStatus.CONFLICT, "TICKET_CLOSED", "This support request is closed. Please send a new one.");
      await tx.supportTicketMessage.create({ data: { ticketId, authorId, body } });
    });
  }

  private async find(id: string, userId?: string) {
    const ticket = await this.prisma.supportTicket.findFirst({ where: { id, ...(userId ? { userId } : {}) }, include: thread });
    if (!ticket) throw apiError(HttpStatus.NOT_FOUND, "SUPPORT_TICKET_NOT_FOUND", "Support ticket not found.");
    return ticket;
  }

  private view(ticket: Awaited<ReturnType<SupportService["find"]>>) {
    return {
      id: ticket.id,
      subject: ticket.subject,
      status: ticket.status,
      messages: ticket.messages.map((message) => ({
        body: message.body,
        createdAt: message.createdAt.toISOString(),
        isStaffReply: message.authorId !== ticket.userId,
      })),
    };
  }

  private message(input: unknown): string {
    const text = input && typeof input === "object" ? (input as Record<string, unknown>).message : undefined;
    if (typeof text !== "string" || !text.trim() || text.length > 5000) {
      throw apiError(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Write a message of up to 5,000 characters.");
    }
    return text.trim();
  }
}
