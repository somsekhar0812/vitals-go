import { HttpStatus, Injectable } from "@nestjs/common";
import { apiError } from "../appointments/api-error.js";
import type { AuthenticatedPrincipal } from "../auth/auth.guard.js";
import { verifyPassword } from "../auth/password.js";
import { LOGIN_PER_EMAIL, RateLimiter } from "../common/rate-limiter.service.js";
import { PrismaService } from "../database/prisma.service.js";
import { MedicalDocumentsService } from "../medical-records/medical-documents.service.js";
import { MailService } from "../notifications/mail.service.js";
import { NotificationsService } from "../notifications/notifications.service.js";

/**
 * Deletes a traveler's account. Files and personal details are removed.
 * Appointment rows stay, without a name or reason, because they are also the
 * hospital's record; so does the access history, which holds no personal text.
 */
@Injectable()
export class AccountDeletionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documents: MedicalDocumentsService,
    private readonly notifications: NotificationsService,
    private readonly mail: MailService,
    private readonly limits: RateLimiter,
  ) {}

  async deleteAccount(principal: AuthenticatedPrincipal, input: unknown): Promise<{ deleted: true }> {
    const id = principal.id;
    const password = input && typeof input === "object" ? (input as Record<string, unknown>).password : undefined;
    if (typeof password !== "string" || password.length > 128) {
      throw apiError(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Enter your password to delete your account.");
    }
    if (principal.platformRole === "ADMIN" || principal.memberships.length > 0) {
      throw apiError(HttpStatus.CONFLICT, "STAFF_ACCOUNT", "Staff accounts are removed by a VitalsGo administrator.");
    }
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id }, select: { email: true, emailVerifiedAt: true, passwordHash: true } });
    const subject = user.email ?? id;
    await this.limits.hit(LOGIN_PER_EMAIL, subject);
    if (!user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      throw apiError(HttpStatus.BAD_REQUEST, "CURRENT_PASSWORD_INCORRECT", "Your password is incorrect.");
    }
    if (await this.prisma.accommodationBooking.count({ where: { travelerId: id, status: "CONFIRMED", checkOut: { gte: new Date() } } })) {
      throw apiError(HttpStatus.CONFLICT, "STAY_CONFIRMED", "You have a confirmed stay. Contact support to cancel it first.");
    }

    // Files first: if storage fails, nothing else has changed and the traveler can try again.
    const files = await this.prisma.medicalDocument.findMany({ where: { ownerId: id, deletedAt: null }, select: { id: true } });
    for (const file of files) await this.documents.remove(id, file.id);

    const now = new Date();
    const cancelled = await this.prisma.$transaction(async (tx) => {
      // Locks the account, so an upload or booking running right now cannot slip through.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${id}))::text AS lock`;
      await tx.user.update({
        where: { id },
        data: { status: "DELETED", email: null, phone: null, passwordHash: null, emailVerifiedAt: null },
      });
      if (await tx.medicalDocument.count({ where: { ownerId: id, deletedAt: null } })) {
        throw apiError(HttpStatus.CONFLICT, "ACCOUNT_CHANGED", "A file was added while your account was being deleted. Please try again.");
      }
      const upcoming = await tx.appointment.findMany({
        where: { travelerId: id, status: { in: ["REQUESTED", "CONFIRMED"] }, slot: { startsAt: { gt: now } } },
        select: { id: true, slotId: true },
      });
      const upcomingIds = upcoming.map((item) => item.id);
      await tx.appointment.updateMany({ where: { id: { in: upcomingIds } }, data: { status: "CANCELLED" } });
      await tx.appointmentSlot.updateMany({
        where: { id: { in: upcoming.map((item) => item.slotId).filter((slot): slot is string => slot !== null) }, status: "BOOKED" },
        data: { status: "AVAILABLE" },
      });
      await tx.appointmentEvent.createMany({
        data: upcomingIds.map((appointmentId) => ({ appointmentId, eventType: "CANCELLED", details: { reason: "account_deleted" } })),
      });
      await tx.appointment.updateMany({ where: { travelerId: id }, data: { reason: null, notes: null } });
      await tx.accommodationBooking.updateMany({ where: { travelerId: id, status: "REQUESTED" }, data: { status: "CANCELLED" } });
      await tx.consent.updateMany({ where: { patientId: id, status: "ACTIVE" }, data: { status: "REVOKED", revokedAt: now } });
      await tx.medicalDocument.updateMany({ where: { ownerId: id }, data: { title: "Deleted document", sourceName: null, notes: null, documentDate: null } });
      await tx.supportTicketMessage.updateMany({ where: { ticket: { userId: id } }, data: { body: "[Removed: account deleted]" } });
      await tx.supportTicket.updateMany({ where: { userId: id }, data: { subject: "[Removed: account deleted]", status: "CLOSED" } });
      await tx.review.updateMany({ where: { travelerId: id }, data: { comment: null } });
      await tx.notification.deleteMany({ where: { userId: id } });
      await tx.notificationPreference.deleteMany({ where: { userId: id } });
      await tx.emailToken.deleteMany({ where: { userId: id } });
      await tx.twoFactor.deleteMany({ where: { userId: id } });
      await tx.healthCardShare.deleteMany({ where: { userId: id } });
      await tx.userSession.deleteMany({ where: { userId: id } });
      await tx.travelerProfile.deleteMany({ where: { userId: id } });
      await tx.accessAuditLog.create({ data: { actorId: id, resourceType: "user", resourceId: id, action: "DELETE_ACCOUNT" } });
      return upcomingIds;
    });
    await this.limits.clear(LOGIN_PER_EMAIL, subject);
    for (const appointmentId of cancelled) await this.notifications.hospitalOnly(appointmentId, "cancelled_by_traveler");
    if (user.email && user.emailVerifiedAt) {
      void this.mail.send(user.email, "Your VitalsGo account was deleted", "Your VitalsGo account, personal details and medical files were deleted. Upcoming appointments were cancelled.\n\nYou will not get any more emails from us.");
    }
    return { deleted: true };
  }
}
