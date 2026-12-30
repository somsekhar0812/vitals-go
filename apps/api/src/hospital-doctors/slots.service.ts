import { HttpStatus, Injectable } from "@nestjs/common";
import { apiError } from "../appointments/api-error.js";
import { PrismaService } from "../database/prisma.service.js";
import { HospitalDoctorsService } from "./hospital-doctors.service.js";

// India has one time zone and no daylight saving.
const TIMEZONE = "Asia/Kolkata";
const OFFSET = "+05:30";
const DAY_MS = 86_400_000;
const MAX_DAYS = 60;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Works out appointment times for the chosen weekdays (0 = Sunday), without touching the database. */
export function planSlots(input: unknown, now = new Date()): Array<{ startsAt: Date; endsAt: Date }> {
  const body = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const { from, to, weekdays, startTime, endTime, slotMinutes } = body;
  const day = (value: unknown) => {
    const parsed = typeof value === "string" && DATE.test(value) ? new Date(`${value}T00:00:00.000Z`) : null;
    return parsed && !Number.isNaN(parsed.valueOf()) && parsed.toISOString().startsWith(value as string) ? parsed.getTime() : null;
  };
  const minutes = (value: unknown) => {
    const match = typeof value === "string" ? TIME.exec(value) : null;
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  };
  const first = day(from);
  const last = day(to);
  const opens = minutes(startTime);
  const closes = minutes(endTime);
  if (first === null || last === null || last < first) throw invalid("Choose a valid first and last date.");
  if (last - first >= MAX_DAYS * DAY_MS || last > now.getTime() + 180 * DAY_MS) throw invalid(`Add up to ${MAX_DAYS} days at a time, within the next 6 months.`);
  if (!Array.isArray(weekdays) || weekdays.length < 1 || weekdays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) throw invalid("Choose at least one day of the week.");
  if (typeof slotMinutes !== "number" || !Number.isInteger(slotMinutes) || slotMinutes < 5 || slotMinutes > 180) throw invalid("Each appointment must be 5 to 180 minutes long.");
  if (opens === null || closes === null || opens + slotMinutes > closes) throw invalid("The end time must leave room for at least one appointment.");
  const slots = [];
  for (let date = first; date <= last; date += DAY_MS) {
    if (!weekdays.includes(new Date(date).getUTCDay())) continue;
    const midnight = new Date(`${new Date(date).toISOString().slice(0, 10)}T00:00:00${OFFSET}`).getTime();
    for (let start = opens; start + slotMinutes <= closes; start += slotMinutes) {
      const startsAt = new Date(midnight + start * 60_000);
      if (startsAt > now) slots.push({ startsAt, endsAt: new Date(startsAt.getTime() + slotMinutes * 60_000) });
    }
  }
  return slots;
}

function invalid(message: string) {
  return apiError(HttpStatus.BAD_REQUEST, "INVALID_SCHEDULE", message);
}

@Injectable()
export class SlotsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly doctors: HospitalDoctorsService,
  ) {}

  async list(hospitalId: string, doctorId: string, date: string | undefined) {
    await this.doctors.owned(hospitalId, doctorId);
    if (!date || !DATE.test(date) || Number.isNaN(Date.parse(date))) throw invalid("Choose a valid date.");
    const from = new Date(`${date}T00:00:00${OFFSET}`);
    const rows = await this.prisma.appointmentSlot.findMany({
      where: { doctorId, startsAt: { gte: from, lt: new Date(from.getTime() + DAY_MS) }, status: { in: ["AVAILABLE", "BOOKED"] } },
      orderBy: { startsAt: "asc" },
    });
    return { items: rows.map((slot) => ({ id: slot.id, startsAt: slot.startsAt.toISOString(), endsAt: slot.endsAt.toISOString(), status: slot.status.toLowerCase() })) };
  }

  /** Never changes existing times: new ones that would overlap are skipped and counted. */
  async add(actorId: string, hospitalId: string, doctorId: string, input: unknown) {
    await this.doctors.owned(hospitalId, doctorId);
    const planned = planSlots(input);
    if (planned.length === 0) throw invalid("There are no future times on the days you chose.");
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`slots:${doctorId}`}))::text AS lock`;
        const existing = await tx.appointmentSlot.findMany({
          where: { doctorId, startsAt: { lt: planned[planned.length - 1].endsAt }, endsAt: { gt: planned[0].startsAt } },
        });
        const open = existing.filter((slot) => slot.status !== "UNAVAILABLE");
        const closed = new Map(existing.filter((slot) => slot.status === "UNAVAILABLE").map((slot) => [`${slot.startsAt.getTime()}-${slot.endsAt.getTime()}`, slot.id]));
        const fits = planned.filter((slot) => !open.some((other) => other.startsAt < slot.endsAt && other.endsAt > slot.startsAt));
        const reopen = fits.map((slot) => closed.get(`${slot.startsAt.getTime()}-${slot.endsAt.getTime()}`)).filter((id): id is string => id !== undefined);
        const create = fits.filter((slot) => !closed.has(`${slot.startsAt.getTime()}-${slot.endsAt.getTime()}`));
        await tx.appointmentSlot.updateMany({ where: { id: { in: reopen } }, data: { status: "AVAILABLE", refreshedAt: new Date() } });
        await tx.appointmentSlot.createMany({ data: create.map((slot) => ({ doctorId, ...slot, timezone: TIMEZONE })) });
        await tx.accessAuditLog.create({
          data: { actorId, resourceType: "doctor", resourceId: doctorId, action: "ADD_APPOINTMENT_TIMES", metadata: { added: fits.length } },
        });
        return { added: fits.length, skipped: planned.length - fits.length };
      },
      { timeout: 20_000 },
    );
  }

  /**
   * Booked times are left alone: the hospital must answer that appointment.
   * Times are marked closed, not deleted, because past appointments refer to them.
   */
  async close(actorId: string, hospitalId: string, doctorId: string, input: unknown) {
    await this.doctors.owned(hospitalId, doctorId);
    const ids = input && typeof input === "object" ? (input as Record<string, unknown>).slotIds : undefined;
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > 300 || ids.some((id) => typeof id !== "string" || !UUID.test(id))) {
      throw invalid("Choose the times to remove.");
    }
    const [closed] = await this.prisma.$transaction([
      this.prisma.appointmentSlot.updateMany({ where: { id: { in: ids }, doctorId, status: "AVAILABLE" }, data: { status: "UNAVAILABLE" } }),
      this.prisma.accessAuditLog.create({
        data: { actorId, resourceType: "doctor", resourceId: doctorId, action: "CLOSE_APPOINTMENT_TIMES", metadata: { requested: ids.length } },
      }),
    ]);
    return { closed: closed.count, notClosed: ids.length - closed.count };
  }
}
