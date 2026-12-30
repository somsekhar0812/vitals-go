import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service.js";
import { MailService } from "./mail.service.js";
import { PushService } from "./push.service.js";

interface Preferences {
  appointmentEmails: boolean;
  phoneNotifications: boolean;
}

export type AppointmentEvent =
  | "requested"
  | "rescheduled"
  | "confirmed"
  | "rejected"
  | "completed"
  | "cancelled_by_traveler"
  | "cancelled_by_hospital";

const footer = (isSample: boolean) =>
  isSample ? "\n\nThis hospital is a sample. No real visit is booked." : "";

const TRAVELER_COPY: Record<AppointmentEvent, [title: string, body: (when: string, hospital: string) => string]> = {
  requested: ["Appointment request received", (when, hospital) => `Your request for ${when} at ${hospital} was sent. It is not confirmed yet.`],
  rescheduled: ["New time requested", (when, hospital) => `You asked to move your appointment at ${hospital} to ${when}. The hospital still needs to confirm it.`],
  confirmed: ["Your appointment is confirmed", (when, hospital) => `${hospital} confirmed your appointment for ${when}.`],
  rejected: ["Appointment not accepted", (when, hospital) => `${hospital} could not accept your request for ${when}. You can choose another time.`],
  completed: ["Appointment completed", (when, hospital) => `${hospital} marked your appointment on ${when} as completed.`],
  cancelled_by_traveler: ["Appointment cancelled", (when, hospital) => `You cancelled your appointment for ${when} at ${hospital}.`],
  cancelled_by_hospital: ["The hospital cancelled your appointment", (when, hospital) => `${hospital} cancelled your appointment for ${when}. Please choose another time or contact the hospital.`],
};

const HOSPITAL_COPY: Partial<Record<AppointmentEvent, string>> = {
  requested: "New appointment request",
  rescheduled: "Appointment moved: please confirm the new time",
  cancelled_by_traveler: "Appointment cancelled by the traveler",
};

const BY_TRAVELER: AppointmentEvent[] = ["requested", "rescheduled", "cancelled_by_traveler"];

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger("Notifications");

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly push: PushService,
  ) {}

  /**
   * Records the update and emails it. Call after the booking change is saved:
   * a notification problem must never undo or fail the booking itself.
   */
  async appointmentChanged(appointmentId: string, event: AppointmentEvent): Promise<void> {
    try {
      const appointment = await this.prisma.appointment.findUnique({
        where: { id: appointmentId },
        select: {
          reference: true,
          slot: { select: { startsAt: true, timezone: true } },
          hospital: { select: { name: true, email: true, isSample: true } },
          traveler: {
            select: {
              id: true,
              email: true,
              emailVerifiedAt: true,
              notificationPreference: { select: { settings: true } },
            },
          },
        },
      });
      if (!appointment) return;
      const when = this.when(appointment.slot);
      const [title, body] = TRAVELER_COPY[event];
      const text = body(when, appointment.hospital.name);
      const { traveler } = appointment;
      const notification = await this.prisma.notification.create({
        data: { userId: traveler.id, type: "APPOINTMENT", title, body: text, data: { appointmentId, event } },
        select: { id: true },
      });
      // Only verified addresses: a mistyped email must not reveal someone's hospital visit.
      const wants = this.settings(traveler.notificationPreference?.settings);
      const canEmail = traveler.email && traveler.emailVerifiedAt && wants.appointmentEmails;
      void this.deliver(
        notification.id,
        canEmail ? traveler.email : null,
        title,
        `${text}\n\nReference: ${appointment.reference}\n\nTo see or change it, open My Journey in VitalsGo.${footer(appointment.hospital.isSample)}`,
      );
      // Nobody needs a buzz for something they just did themselves.
      if (wants.phoneNotifications && !BY_TRAVELER.includes(event)) void this.buzz(notification.id, traveler.id, "appointment");
      this.emailHospital(event, appointment.reference, when, appointment.hospital);
    } catch (error) {
      this.logger.error(`Appointment notification failed: ${error instanceof Error ? error.name : "unknown error"}`);
    }
  }

  /** The reply itself stays inside VitalsGo, because it may be private. */
  async supportReplied(userId: string, ticketId: string): Promise<void> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, emailVerifiedAt: true, status: true, notificationPreference: { select: { settings: true } } },
      });
      if (user?.status !== "ACTIVE") return;
      const title = "VitalsGo support replied";
      const text = "There is a new reply to your support request.";
      const notification = await this.prisma.notification.create({
        data: { userId, type: "SUPPORT", title, body: text, data: { ticketId } },
        select: { id: true },
      });
      void this.deliver(notification.id, user.emailVerifiedAt ? user.email : null, title, `${text}\n\nTo read it, sign in to VitalsGo and open Help.`);
      if (this.settings(user.notificationPreference?.settings).phoneNotifications) void this.buzz(notification.id, userId, "support");
    } catch (error) {
      this.logger.error(`Support notification failed: ${error instanceof Error ? error.name : "unknown error"}`);
    }
  }

  /** For a deleted account: the hospital still needs to know the visit is off. */
  async hospitalOnly(appointmentId: string, event: AppointmentEvent): Promise<void> {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      select: { reference: true, slot: { select: { startsAt: true, timezone: true } }, hospital: { select: { email: true, isSample: true } } },
    });
    if (appointment) this.emailHospital(event, appointment.reference, this.when(appointment.slot), appointment.hospital);
  }

  /** No patient name or reason: staff sign in to see those. */
  private emailHospital(event: AppointmentEvent, reference: string, when: string, { email, isSample }: { email: string | null; isSample: boolean }): void {
    const subject = HOSPITAL_COPY[event];
    if (!subject || !email) return;
    void this.mail.send(
      email,
      `${subject} (${reference})`,
      `${subject}.\n\nReference: ${reference}\nTime: ${when}\n\nSign in to the VitalsGo hospital portal to see the details.${footer(isSample)}`,
    );
  }

  private when(slot: { startsAt: Date; timezone: string } | null): string {
    if (!slot) return "the requested time";
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: slot.timezone,
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(slot.startsAt);
  }

  async list(userId: string, page: number, limit: number) {
    const where = { userId };
    const [total, unread, rows] = await this.prisma.$transaction([
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: { deliveries: true },
      }),
    ]);
    return {
      items: rows.map((row) => ({
        id: row.id,
        type: row.type.toLowerCase(),
        title: row.title,
        body: row.body,
        readAt: row.readAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
        deliveries: row.deliveries.map((delivery) => ({
          channel: delivery.channel,
          status: delivery.status.toLowerCase(),
          attemptedAt: delivery.attemptedAt.toISOString(),
          deliveredAt: null,
        })),
      })),
      page,
      limit,
      total,
      unread,
    };
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
    return { success: true };
  }

  async preferences(userId: string) {
    const row = await this.prisma.notificationPreference.findUnique({ where: { userId } });
    return this.settings(row?.settings);
  }

  async updatePreferences(userId: string, input: unknown) {
    const body = input && typeof input === "object" && !Array.isArray(input) ? (input as Record<string, unknown>) : {};
    const keys = Object.keys(body);
    if (keys.length === 0 || keys.some((key) => !["appointmentEmails", "phoneNotifications"].includes(key) || typeof body[key] !== "boolean")) {
      throw new BadRequestException({ code: "VALIDATION_ERROR", message: "The notification preferences are invalid." });
    }
    const settings = { ...(await this.preferences(userId)), ...body };
    await this.prisma.notificationPreference.upsert({
      where: { userId },
      create: { userId, settings },
      update: { settings },
    });
    return settings;
  }

  private settings(value: unknown): Preferences {
    const saved = value && typeof value === "object" ? (value as Partial<Preferences>) : {};
    return { appointmentEmails: saved.appointmentEmails !== false, phoneNotifications: saved.phoneNotifications !== false };
  }

  private async buzz(notificationId: string, userId: string, topic: "appointment" | "support") {
    try {
      const status = await this.push.send(userId, topic);
      if (status !== "SKIPPED") await this.prisma.notificationDelivery.create({ data: { notificationId, channel: "phone", status } });
    } catch {
      this.logger.error("Phone notification status could not be saved.");
    }
  }

  private async deliver(notificationId: string, to: string | null, subject: string, text: string) {
    try {
      const status = to ? await this.mail.send(to, subject, text) : "SKIPPED";
      await this.prisma.notificationDelivery.create({ data: { notificationId, channel: "email", status } });
    } catch {
      this.logger.error("Email delivery status could not be saved.");
    }
  }
}
