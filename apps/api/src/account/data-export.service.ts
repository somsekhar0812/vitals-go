import { Injectable } from "@nestjs/common";
import { DATA_COPIES, RateLimiter } from "../common/rate-limiter.service.js";
import { PrismaService } from "../database/prisma.service.js";

/** A copy of what VitalsGo holds about one traveler. Files themselves are downloaded from Medical Locker. */
@Injectable()
export class DataExportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly limits: RateLimiter,
  ) {}

  async copy(userId: string) {
    await this.limits.hit(DATA_COPIES, userId);
    await this.prisma.accessAuditLog.create({ data: { actorId: userId, resourceType: "user", resourceId: userId, action: "DOWNLOAD_MY_DATA" } });
    const [account, appointments, documents, sharing, supportRequests, reviews, notifications] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          email: true, phone: true, emailVerifiedAt: true, createdAt: true,
          profile: { select: { fullName: true, dateOfBirth: true, language: true, emergencyContactName: true, emergencyContactPhone: true, accessibilityPreferences: true } },
          notificationPreference: { select: { settings: true } },
        },
      }),
      this.prisma.appointment.findMany({
        where: { travelerId: userId },
        select: { reference: true, status: true, reason: true, notes: true, createdAt: true, hospital: { select: { name: true, city: true } }, doctor: { select: { name: true } }, slot: { select: { startsAt: true } } },
        orderBy: { createdAt: "asc" },
      }),
      this.prisma.medicalDocument.findMany({
        where: { ownerId: userId, deletedAt: null },
        select: { title: true, category: true, mimeType: true, documentDate: true, notes: true, uploadedAt: true },
        orderBy: { uploadedAt: "asc" },
      }),
      this.prisma.consent.findMany({
        where: { patientId: userId },
        select: {
          purpose: true, status: true, startsAt: true, expiresAt: true, revokedAt: true,
          hospital: { select: { name: true } },
          documents: { select: { document: { select: { title: true } } } },
          auditLogs: { select: { action: true, createdAt: true }, orderBy: { createdAt: "asc" } },
        },
        orderBy: { createdAt: "asc" },
      }),
      this.prisma.supportTicket.findMany({
        where: { userId },
        select: { subject: true, status: true, createdAt: true, messages: { select: { body: true, authorId: true, createdAt: true }, orderBy: { createdAt: "asc" } } },
        orderBy: { createdAt: "asc" },
      }),
      this.prisma.review.findMany({ where: { travelerId: userId }, select: { rating: true, comment: true, status: true, createdAt: true, hospital: { select: { name: true } } } }),
      this.prisma.notification.findMany({ where: { userId }, select: { title: true, body: true, createdAt: true, readAt: true }, orderBy: { createdAt: "asc" } }),
    ]);
    return {
      madeAt: new Date().toISOString(),
      account,
      appointments,
      documents,
      sharing,
      supportRequests: supportRequests.map(({ messages, ...ticket }) => ({
        ...ticket,
        messages: messages.map(({ authorId, ...message }) => ({ from: authorId === userId ? "you" : "support", ...message })),
      })),
      reviews,
      notifications,
    };
  }
}
