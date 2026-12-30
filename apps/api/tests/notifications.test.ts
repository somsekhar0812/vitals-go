import { DOCTOR_A, HOSPITAL_A, integration, uniqueEmail } from "./integration.js";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PrismaService } from "../src/database/prisma.service.js";
import { MailService } from "../src/notifications/mail.service.js";
import type { PushService } from "../src/notifications/push.service.js";
import { NotificationsService } from "../src/notifications/notifications.service.js";

const prisma = new PrismaService();
const send = vi.fn().mockResolvedValue("SENT");
const service = new NotificationsService(prisma, { configured: true, send } as unknown as MailService, { send: vi.fn().mockResolvedValue("SKIPPED") } as unknown as PushService);

it("never sends mail when email is not configured", async () => {
  expect(await new MailService().send("person@vitalsgo.example", "x", "y")).toBe("SKIPPED");
});

describe.skipIf(!integration)("appointment notifications", () => {
  let email: string;
  let userId: string;
  let appointmentId: string;
  beforeEach(async () => {
    send.mockClear();
    email = uniqueEmail("notify");
    const user = await prisma.user.create({
      data: { email, emailVerifiedAt: new Date(), profile: { create: { fullName: "Private Name" } } },
    });
    userId = user.id;
    appointmentId = (await prisma.appointment.create({
      data: { reference: uniqueEmail("ref"), travelerId: userId, hospitalId: HOSPITAL_A, doctorId: DOCTOR_A, reason: "Private reason" },
    })).id;
  });
  afterEach(async () => {
    await prisma.appointment.deleteMany({ where: { travelerId: userId } });
    await prisma.user.delete({ where: { id: userId } });
  });
  afterAll(async () => prisma.$disconnect());
  const delivered = () => vi.waitFor(async () => {
    const [item] = (await service.list(userId, 1, 20)).items;
    expect(item.deliveries).toHaveLength(1);
    return item;
  });
  const toTraveler = () => send.mock.calls.filter(([to]) => to === email);

  it("records and emails a confirmation without the visit reason", async () => {
    await service.appointmentChanged(appointmentId, "confirmed");
    expect(await delivered()).toMatchObject({ title: "Your appointment is confirmed", readAt: null });
    expect(toTraveler()).toHaveLength(1);
    expect(JSON.stringify(send.mock.calls)).not.toContain("Private reason");
    await service.markAllRead(userId);
    expect((await service.list(userId, 1, 20)).unread).toBe(0);
  });

  it("does not put the patient's name in the hospital email", async () => {
    await service.appointmentChanged(appointmentId, "requested");
    expect(send.mock.calls.filter(([to]) => to !== email)).toHaveLength(1);
    expect(JSON.stringify(send.mock.calls)).not.toContain("Private Name");
  });

  it("does not email unverified addresses or people who turned emails off", async () => {
    await prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: null } });
    await service.appointmentChanged(appointmentId, "confirmed");
    expect((await delivered()).deliveries[0].status).toBe("skipped");
    await prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
    await expect(service.updatePreferences(userId, { appointmentEmails: "no" })).rejects.toThrow();
    await service.updatePreferences(userId, { appointmentEmails: false });
    await service.appointmentChanged(appointmentId, "rejected");
    expect(toTraveler()).toHaveLength(0);
  });

  it("never fails the booking when notifications fail", async () => {
    await expect(service.appointmentChanged("not-an-id", "confirmed")).resolves.toBeUndefined();
  });
});
