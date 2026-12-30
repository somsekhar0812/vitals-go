import { DOCTOR_A, HOSPITAL_A, integration, uniqueEmail } from "./integration.js";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountDeletionService } from "../src/account/account-deletion.service.js";
import type { AuthenticatedPrincipal } from "../src/auth/auth.guard.js";
import { hashPassword } from "../src/auth/password.js";
import { RateLimiter } from "../src/common/rate-limiter.service.js";
import { PrismaService } from "../src/database/prisma.service.js";
import { MedicalDocumentsService } from "../src/medical-records/medical-documents.service.js";
import { VirusScanner } from "../src/medical-records/virus-scanner.service.js";
import type { StorageService } from "../src/medical-records/storage.service.js";
import type { MailService } from "../src/notifications/mail.service.js";
import type { NotificationsService } from "../src/notifications/notifications.service.js";

const PASSWORD = "Synthetic-Pass-1234";
const prisma = new PrismaService();
const limits = new RateLimiter(prisma);
const storage = { put: vi.fn(), remove: vi.fn(async () => undefined) };
const hospitalOnly = vi.fn();
const documents = new MedicalDocumentsService(prisma, storage as unknown as StorageService, limits, new VirusScanner());
const deletion = new AccountDeletionService(
  prisma, documents, { hospitalOnly } as unknown as NotificationsService, { send: vi.fn() } as unknown as MailService, limits,
);

describe.skipIf(!integration)("account deletion", () => {
  let email: string;
  let id: string;
  let slotId: string;
  let appointmentId: string;
  const me = (extra: Partial<AuthenticatedPrincipal> = {}): AuthenticatedPrincipal => ({ id, sessionId: "s", platformRole: "TRAVELER", memberships: [], ...extra });
  const pdf = Buffer.from("%PDF-1.7 synthetic");
  beforeEach(async () => {
    vi.clearAllMocks();
    email = uniqueEmail("delete-me");
    id = (await prisma.user.create({
      data: { email, passwordHash: hashPassword(PASSWORD), profile: { create: { fullName: "Private Name" } }, sessions: { create: { tokenHash: email, expiresAt: new Date(Date.now() + 1e7) } } },
    })).id;
    const startsAt = new Date(Date.now() + 100 * 86_400_000 + Math.floor(Math.random() * 1e8));
    slotId = (await prisma.appointmentSlot.create({ data: { doctorId: DOCTOR_A, startsAt, endsAt: new Date(startsAt.getTime() + 1), timezone: "Asia/Kolkata", status: "BOOKED" } })).id;
    appointmentId = (await prisma.appointment.create({ data: { reference: uniqueEmail("ref"), travelerId: id, hospitalId: HOSPITAL_A, doctorId: DOCTOR_A, slotId, status: "CONFIRMED", reason: "Private reason" } })).id;
    await documents.upload(id, { buffer: pdf, size: pdf.length }, { title: "Private file", category: "other" });
    await prisma.supportTicket.create({ data: { userId: id, subject: "Private subject", messages: { create: { authorId: id, body: "Private message" } } } });
  });
  afterAll(async () => {
    await prisma.appointmentSlot.deleteMany({ where: { doctorId: DOCTOR_A, startsAt: { gt: new Date(Date.now() + 90 * 86_400_000) }, appointments: { none: { status: { in: ["REQUESTED", "CONFIRMED"] } } } } });
    await prisma.$disconnect();
  });

  it("needs the right password and refuses staff", async () => {
    await expect(deletion.deleteAccount(me(), {})).rejects.toMatchObject({ status: 400 });
    await expect(deletion.deleteAccount(me(), { password: "wrong-password-123" })).rejects.toMatchObject({ response: { code: "CURRENT_PASSWORD_INCORRECT" } });
    await expect(deletion.deleteAccount(me({ platformRole: "ADMIN" }), { password: PASSWORD })).rejects.toMatchObject({ response: { code: "STAFF_ACCOUNT" } });
    expect((await prisma.user.findUniqueOrThrow({ where: { id } })).status).toBe("ACTIVE");
    expect(storage.remove).not.toHaveBeenCalled();
  });

  it("changes nothing when files cannot be removed", async () => {
    storage.remove.mockRejectedValueOnce(new Error("storage down"));
    await expect(deletion.deleteAccount(me(), { password: PASSWORD })).rejects.toThrow();
    expect(await prisma.user.findUnique({ where: { id } })).toMatchObject({ status: "ACTIVE", email });
    expect((await prisma.appointment.findUniqueOrThrow({ where: { id: appointmentId } })).status).toBe("CONFIRMED");
  });

  it("removes files and personal details, cancels visits and frees the email", async () => {
    await deletion.deleteAccount(me(), { password: PASSWORD });
    expect(storage.remove).toHaveBeenCalledTimes(1);
    expect(hospitalOnly).toHaveBeenCalledWith(appointmentId, "cancelled_by_traveler");
    const user = await prisma.user.findUniqueOrThrow({
      where: { id },
      include: { profile: true, sessions: true, notifications: true, appointments: true, medicalDocuments: true, supportTickets: { include: { messages: true } } },
    });
    expect(user).toMatchObject({ status: "DELETED", email: null, passwordHash: null, profile: null, sessions: [] });
    expect(user.appointments[0]).toMatchObject({ status: "CANCELLED", reason: null });
    expect(JSON.stringify(user, (_key, value) => (typeof value === "bigint" ? Number(value) : value))).not.toContain("Private");
    expect((await prisma.appointmentSlot.findUniqueOrThrow({ where: { id: slotId } })).status).toBe("AVAILABLE");
    await expect(prisma.user.create({ data: { email } })).resolves.toBeTruthy();
    await prisma.user.deleteMany({ where: { email } });
  });

  it("does not keep a file uploaded during or after deletion", async () => {
    await deletion.deleteAccount(me(), { password: PASSWORD });
    storage.remove.mockClear();
    await expect(documents.upload(id, { buffer: pdf, size: pdf.length }, { title: "Late", category: "other" })).rejects.toMatchObject({ status: 401 });
    expect(storage.remove).toHaveBeenCalledTimes(1);
  });
});
