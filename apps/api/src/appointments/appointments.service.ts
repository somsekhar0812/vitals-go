import { Injectable, HttpStatus } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { apiError } from "./api-error.js";
import { PrismaService } from "../database/prisma.service.js";
import { NotificationsService } from "../notifications/notifications.service.js";

const ACTIVE_APPOINTMENT_STATES = ["REQUESTED", "CONFIRMED"] as const;
const TIME_ZONE = "Asia/Kolkata";

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(patientId: string, input: unknown, idempotencyKey?: string) {
    const key = this.normalizeIdempotencyKey(idempotencyKey);

    // Fast path: if this exact request was already processed, return the prior
    // result instead of creating a duplicate appointment (duplicate taps/retries).
    if (key) {
      const prior = await this.prisma.appointment.findUnique({
        where: {
          travelerId_idempotencyKey: { travelerId: patientId, idempotencyKey: key },
        },
        include: {
          slot: true,
          doctor: { select: { name: true } },
          hospital: { select: { name: true, address: true, city: true, isSample: true } },
        },
      });
      if (prior) return this.publicAppointment(prior);
    }

    const body = this.asObject(input);
    if (
      Object.keys(body).some(
        (key) =>
          !["doctorId", "slotId", "date", "reason", "notes"].includes(key),
      )
    ) {
      throw apiError(
        HttpStatus.BAD_REQUEST,
        "INVALID_APPOINTMENT",
        "The appointment request contains unsupported fields.",
      );
    }
    const doctorId = this.uuid(body.doctorId, "doctorId");
    const slotId = this.uuid(body.slotId, "slotId");
    const date = this.date(body.date);
    const reason = this.optionalText(body.reason, "reason", 500);
    const notes = this.optionalText(body.notes, "notes", 2000);
    const slot = await this.prisma.appointmentSlot.findUnique({
      where: { id: slotId },
      include: { doctor: { include: { hospital: { select: { verificationStatus: true } } } } },
    });
    if (
      !slot ||
      slot.doctorId !== doctorId ||
      slot.startsAt <= new Date() ||
      !this.isBookable(slot.doctor) ||
      this.dateAtHospitalTime(slot.startsAt) !== date
    ) {
      throw apiError(
        HttpStatus.CONFLICT,
        "SLOT_UNAVAILABLE",
        "The selected slot is not available.",
      );
    }

    let appointment;
    try {
      appointment = await this.serializable(
      async (tx) => {
        await tx.$queryRaw`
          SELECT pg_advisory_xact_lock(hashtext(${patientId}))::text AS lock
        `;
        const active = await tx.user.count({ where: { id: patientId, status: "ACTIVE" } });
        if (!active) {
          throw apiError(HttpStatus.UNAUTHORIZED, "AUTHENTICATION_REQUIRED", "Authentication is required");
        }
        const existing = await tx.appointment.findMany({
          where: {
            travelerId: patientId,
            status: { in: [...ACTIVE_APPOINTMENT_STATES] },
          },
          include: { slot: true },
        });
        const hasOverlap = existing.some(
          (appointment) =>
            appointment.slot &&
            appointment.slot.startsAt < slot.endsAt &&
            appointment.slot.endsAt > slot.startsAt,
        );
        if (hasOverlap) {
          throw apiError(
            HttpStatus.CONFLICT,
            "APPOINTMENT_CONFLICT",
            "You already have an appointment at that time.",
          );
        }

        const claimed = await tx.appointmentSlot.updateMany({
          where: { id: slotId, status: "AVAILABLE" },
          data: { status: "BOOKED" },
        });
        if (claimed.count !== 1) {
          throw apiError(
            HttpStatus.CONFLICT,
            "SLOT_UNAVAILABLE",
            "The selected slot is no longer available.",
          );
        }

        const id = randomUUID();
        const created = await tx.appointment.create({
          data: {
            id,
            reference: `VG-${id.slice(0, 8).toUpperCase()}`,
            travelerId: patientId,
            hospitalId: slot.doctor.hospitalId,
            doctorId,
            slotId,
            status: "REQUESTED",
            reason,
            notes,
            idempotencyKey: key,
            events: {
              create: {
                eventType: "REQUESTED",
                details: { source: "traveler_app" },
              },
            },
          },
          include: {
            slot: true,
            doctor: { select: { name: true } },
            hospital: { select: { name: true, address: true, city: true, isSample: true } },
          },
        });
        return created;
      },
      );
    } catch (error) {
      // Concurrent request with the same idempotency key won the race: return
      // the appointment it created rather than surfacing a constraint error.
      if (
        key &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const prior = await this.prisma.appointment.findUnique({
          where: {
            travelerId_idempotencyKey: { travelerId: patientId, idempotencyKey: key },
          },
          include: {
            slot: true,
            doctor: { select: { name: true } },
            hospital: { select: { name: true, address: true, city: true, isSample: true } },
          },
        });
        if (prior) return this.publicAppointment(prior);
      }
      throw error;
    }

    await this.notifications.appointmentChanged(appointment.id, "requested");
    return this.publicAppointment(appointment);
  }

  /**
   * Under strict isolation PostgreSQL can stop one of two unrelated bookings and
   * ask for it to be run again. Nothing was saved, so running it again is safe.
   */
  private async serializable<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.prisma.$transaction(work, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      } catch (error) {
        const retry = error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034";
        if (!retry || attempt >= 6) throw error;
        await new Promise((resolve) => setTimeout(resolve, attempt * 15 + Math.random() * 40));
      }
    }
  }

  private normalizeIdempotencyKey(value: unknown): string | null {
    if (value === undefined || value === null) return null;
    if (typeof value !== "string") {
      throw apiError(
        HttpStatus.BAD_REQUEST,
        "INVALID_IDEMPOTENCY_KEY",
        "The idempotency key must be a string.",
      );
    }
    const trimmed = value.trim();
    if (trimmed.length === 0) return null;
    if (trimmed.length > 200 || !/^[A-Za-z0-9_.:-]+$/.test(trimmed)) {
      throw apiError(
        HttpStatus.BAD_REQUEST,
        "INVALID_IDEMPOTENCY_KEY",
        "The idempotency key must be 1-200 characters of letters, digits, or _.:-",
      );
    }
    return trimmed;
  }

  async listMine(patientId: string, page: number, limit: number) {
    const where = { travelerId: patientId };
    const [total, appointments] = await this.prisma.$transaction([
      this.prisma.appointment.count({ where }),
      this.prisma.appointment.findMany({
        where,
        include: {
          slot: true,
          doctor: { select: { name: true } },
          hospital: { select: { name: true, address: true, city: true, isSample: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      items: appointments.map((item) => this.publicAppointment(item)),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      dataSource: "postgresql",
    };
  }

  async getById(patientId: string, appointmentId: string) {
    if (!this.isUuid(appointmentId)) {
      throw this.notFound();
    }
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, travelerId: patientId },
      include: {
        slot: true,
        doctor: { select: { name: true } },
        hospital: { select: { name: true, address: true, city: true, isSample: true } },
      },
    });
    if (!appointment) throw this.notFound();
    return this.publicAppointment(appointment);
  }

  async cancel(patientId: string, appointmentId: string) {
    if (!this.isUuid(appointmentId)) throw this.notFound();
    const cancelled = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT pg_advisory_xact_lock(hashtext(${patientId}))::text AS lock
      `;
      const appointment = await tx.appointment.findFirst({
        where: { id: appointmentId, travelerId: patientId },
        include: { slot: true },
      });
      if (!appointment) throw this.notFound();
      if (!this.canTravelerChange(appointment)) {
        throw apiError(
          HttpStatus.CONFLICT,
          "INVALID_STATUS_TRANSITION",
          "This appointment cannot be cancelled.",
        );
      }
      // Guard on the status we read: hospital staff may be updating it too.
      const changed = await tx.appointment.updateMany({
        where: { id: appointment.id, status: appointment.status },
        data: { status: "CANCELLED" },
      });
      if (changed.count !== 1) {
        throw apiError(
          HttpStatus.CONFLICT,
          "APPOINTMENT_CHANGED",
          "The appointment changed. Refresh and try again.",
        );
      }
      const updated = await tx.appointment.update({
        where: { id: appointment.id },
        data: {
          events: {
            create: {
              eventType: "CANCELLED",
              details: { previousStatus: appointment.status },
            },
          },
        },
        include: {
          slot: true,
          doctor: { select: { name: true } },
          hospital: { select: { name: true, address: true, city: true, isSample: true } },
        },
      });
      if (appointment.slot) {
        await tx.appointmentSlot.updateMany({
          where: { id: appointment.slot.id, status: "BOOKED" },
          data: { status: "AVAILABLE" },
        });
      }
      return this.publicAppointment(updated);
    });
    await this.notifications.appointmentChanged(appointmentId, "cancelled_by_traveler");
    return cancelled;
  }

  async reschedule(patientId: string, appointmentId: string, input: unknown) {
    if (!this.isUuid(appointmentId)) throw this.notFound();
    const body = this.asObject(input);
    if (Object.keys(body).some((key) => !["slotId", "date"].includes(key))) {
      throw apiError(
        HttpStatus.BAD_REQUEST,
        "INVALID_RESCHEDULE",
        "The reschedule request contains unsupported fields.",
      );
    }
    const newSlotId = this.uuid(body.slotId, "slotId");
    const date = this.date(body.date);

    const appointment = await this.serializable(
      async (tx) => {
        await tx.$queryRaw`
          SELECT pg_advisory_xact_lock(hashtext(${patientId}))::text AS lock
        `;
        const existing = await tx.appointment.findFirst({
          where: { id: appointmentId, travelerId: patientId },
          include: { slot: true },
        });
        if (!existing) throw this.notFound();
        if (!this.canTravelerChange(existing)) {
          throw apiError(
            HttpStatus.CONFLICT,
            "INVALID_STATUS_TRANSITION",
            "This appointment cannot be rescheduled.",
          );
        }
        if (existing.slotId === newSlotId) {
          throw apiError(
            HttpStatus.CONFLICT,
            "SLOT_UNCHANGED",
            "Choose a different slot to reschedule.",
          );
        }

        const newSlot = await tx.appointmentSlot.findUnique({
          where: { id: newSlotId },
          include: { doctor: { include: { hospital: { select: { verificationStatus: true } } } } },
        });
        if (
          !newSlot ||
          newSlot.doctorId !== existing.doctorId ||
          newSlot.startsAt <= new Date() ||
          !this.isBookable(newSlot.doctor) ||
          this.dateAtHospitalTime(newSlot.startsAt) !== date
        ) {
          throw apiError(
            HttpStatus.CONFLICT,
            "SLOT_UNAVAILABLE",
            "The selected slot is not available for this doctor on that date.",
          );
        }

        // Overlap against the traveler's OTHER active appointments.
        const others = await tx.appointment.findMany({
          where: {
            travelerId: patientId,
            id: { not: appointmentId },
            status: { in: [...ACTIVE_APPOINTMENT_STATES] },
          },
          include: { slot: true },
        });
        const hasOverlap = others.some(
          (other) =>
            other.slot &&
            other.slot.startsAt < newSlot.endsAt &&
            other.slot.endsAt > newSlot.startsAt,
        );
        if (hasOverlap) {
          throw apiError(
            HttpStatus.CONFLICT,
            "APPOINTMENT_CONFLICT",
            "You already have an appointment at that time.",
          );
        }

        const claimed = await tx.appointmentSlot.updateMany({
          where: { id: newSlotId, status: "AVAILABLE" },
          data: { status: "BOOKED" },
        });
        if (claimed.count !== 1) {
          throw apiError(
            HttpStatus.CONFLICT,
            "SLOT_UNAVAILABLE",
            "The selected slot is no longer available.",
          );
        }
        if (existing.slotId) {
          await tx.appointmentSlot.updateMany({
            where: { id: existing.slotId, status: "BOOKED" },
            data: { status: "AVAILABLE" },
          });
        }

        const updated = await tx.appointment.update({
          where: { id: appointmentId },
          data: {
            slotId: newSlotId,
            // The hospital agreed to the old time only, so it must confirm again.
            status: "REQUESTED",
            events: {
              create: {
                eventType: "RESCHEDULED",
                details: {
                  from: existing.slotId,
                  to: newSlotId,
                  previousStatus: existing.status,
                },
              },
            },
          },
          include: {
            slot: true,
            doctor: { select: { name: true } },
            hospital: { select: { name: true, address: true, city: true, isSample: true } },
          },
        });
        return updated;
      },
    );

    await this.notifications.appointmentChanged(appointmentId, "rescheduled");
    return this.publicAppointment(appointment);
  }

  /** Travelers may change a pending request, or a confirmed visit that has not started. */
  private canTravelerChange(appointment: {
    status: string;
    slot: { startsAt: Date } | null;
  }): boolean {
    if (appointment.status === "REQUESTED") return true;
    return (
      appointment.status === "CONFIRMED" &&
      appointment.slot !== null &&
      appointment.slot.startsAt > new Date()
    );
  }

  private isBookable(doctor: { status: string; isListed: boolean; hospital: { verificationStatus: string } }): boolean {
    return doctor.status === "VERIFIED" && doctor.isListed && doctor.hospital.verificationStatus === "VERIFIED";
  }

  private publicAppointment(appointment: {
    id: string;
    reference: string;
    doctorId: string;
    hospitalId: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    slot: {
      id: string;
      startsAt: Date;
      endsAt: Date;
      timezone: string;
    } | null;
    doctor: { name: string };
    hospital: { name: string; address: string; city: string; isSample: boolean };
  }) {
    if (!appointment.slot) {
      throw apiError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        "APPOINTMENT_SLOT_MISSING",
        "The appointment slot is unavailable.",
      );
    }
    return {
      id: appointment.id,
      reference: appointment.reference,
      doctorId: appointment.doctorId,
      doctorName: appointment.doctor.name,
      hospitalId: appointment.hospitalId,
      hospital: appointment.hospital,
      slotId: appointment.slot.id,
      date: this.dateAtHospitalTime(appointment.slot.startsAt),
      startTime: this.timeAtHospitalTime(appointment.slot.startsAt),
      endTime: this.timeAtHospitalTime(appointment.slot.endsAt),
      timezone: appointment.slot.timezone,
      status: appointment.status.toLowerCase(),
      source: appointment.hospital.isSample ? ("synthetic-demo" as const) : ("hospital" as const),
      ...this.confirmation(appointment.status, appointment.hospital.isSample),
      createdAt: appointment.createdAt.toISOString(),
      updatedAt: appointment.updatedAt.toISOString(),
    };
  }

  /** Only a real hospital's own staff can make a booking "confirmed"; samples say what they are. */
  private confirmation(status: string, isSample: boolean) {
    if (status !== "CONFIRMED") {
      return {
        confirmationStatus: "not_confirmed" as const,
        message: isSample
          ? "Sample request only. No real appointment was made."
          : status === "REQUESTED"
            ? "Your request was sent to the hospital. It is not confirmed until the hospital accepts it."
            : "This appointment is not active.",
      };
    }
    return isSample
      ? {
          confirmationStatus: "confirmed_by_hospital_staff" as const,
          message: "Confirmed by a sample hospital. This is not a real appointment.",
        }
      : { confirmationStatus: "confirmed" as const, message: "The hospital confirmed your appointment." };
  }

  private asObject(input: unknown): Record<string, unknown> {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw apiError(
        HttpStatus.BAD_REQUEST,
        "INVALID_APPOINTMENT",
        "A valid appointment request is required.",
      );
    }
    return input as Record<string, unknown>;
  }

  private uuid(value: unknown, field: string): string {
    if (typeof value !== "string" || !this.isUuid(value)) {
      throw apiError(
        HttpStatus.BAD_REQUEST,
        "INVALID_APPOINTMENT",
        `A valid ${field} is required.`,
      );
    }
    return value;
  }

  private isUuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    );
  }

  private date(value: unknown): string {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw apiError(
        HttpStatus.BAD_REQUEST,
        "INVALID_APPOINTMENT",
        "A valid appointment date is required.",
      );
    }
    const date = new Date(`${value}T00:00:00.000Z`);
    if (
      Number.isNaN(date.valueOf()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      throw apiError(
        HttpStatus.BAD_REQUEST,
        "INVALID_APPOINTMENT",
        "A valid appointment date is required.",
      );
    }
    return value;
  }

  private optionalText(value: unknown, field: string, maxLength: number) {
    if (value === undefined || value === null) return undefined;
    if (
      typeof value !== "string" ||
      value.trim().length === 0 ||
      value.length > maxLength
    ) {
      throw apiError(
        HttpStatus.BAD_REQUEST,
        "INVALID_APPOINTMENT",
        `A valid ${field} is required.`,
      );
    }
    return value.trim();
  }

  private dateAtHospitalTime(date: Date): string {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }

  private timeAtHospitalTime(date: Date): string {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: TIME_ZONE,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date);
  }

  private notFound() {
    return apiError(
      HttpStatus.NOT_FOUND,
      "APPOINTMENT_NOT_FOUND",
      "Appointment not found.",
    );
  }
}
