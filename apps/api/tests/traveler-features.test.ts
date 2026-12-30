import { DOCTOR_A, HOSPITAL_A, integration, uniqueEmail } from "./integration.js";
import QRCode from "qrcode";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DataExportService } from "../src/account/data-export.service.js";
import { RateLimiter } from "../src/common/rate-limiter.service.js";
import { PrismaService } from "../src/database/prisma.service.js";
import { HealthCardService } from "../src/health-card/health-card.service.js";
import { ConsentsService } from "../src/medical-records/consents.service.js";
import { OpenStreetMapAdapter } from "../src/nearby/open-street-map.adapter.js";
import type { MailService } from "../src/notifications/mail.service.js";
import { NotificationsService } from "../src/notifications/notifications.service.js";
import { PushService } from "../src/notifications/push.service.js";
import { ReviewsService } from "../src/reviews/reviews.service.js";
import { SupportService } from "../src/support/support.service.js";

const code = (value: string) => ({ response: { code: value } });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("hospitals from our copy of OpenStreetMap", () => {
  const map = new OpenStreetMapAdapter();
  it("finds the nearest ones without telling anyone the position", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const items = await map.searchNearby({ lat: 12.9716, lng: 77.5946, radiusMeters: 7500, limit: 20 });
    expect(items).toHaveLength(20);
    const distances = items.map((item) => item.distanceMeters!);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
    expect(distances.at(-1)).toBeLessThanOrEqual(7500);
    expect(items.every((item) => !item.verified && !item.bookable && item.name && item.location)).toBe(true);
    expect(fetcher).not.toHaveBeenCalled();
    expect(await map.searchNearby({ lat: 0, lng: 0, radiusMeters: 7500, limit: 20 })).toEqual([]);
  });
  it("steps aside when Google Places is set up", () => {
    vi.stubEnv("GOOGLE_MAPS_API_KEY", "");
    expect(map.isConfigured()).toBe(true);
    vi.stubEnv("GOOGLE_MAPS_API_KEY", "synthetic");
    expect(map.isConfigured()).toBe(false);
  });
});

describe.skipIf(!integration)("traveler features", () => {
  const prisma = new PrismaService();
  const limits = new RateLimiter(prisma);
  const send = vi.fn().mockResolvedValue("SENT");
  const push = new PushService(prisma);
  const notifications = new NotificationsService(prisma, { configured: true, send } as unknown as MailService, push);
  const support = new SupportService(prisma, notifications, limits);
  const reviews = new ReviewsService(prisma);
  const cards = new HealthCardService(prisma);
  let me: string;
  let other: string;
  const person = async (name: string) => (await prisma.user.create({
    data: { email: uniqueEmail(name), emailVerifiedAt: new Date(), profile: { create: { fullName: "Synthetic Person", emergencyContactName: "Synthetic Friend", emergencyContactPhone: "+910000000000" } } },
  })).id;
  const visit = (status: "REQUESTED" | "COMPLETED" | "CONFIRMED") => prisma.appointment.create({ data: { reference: uniqueEmail("ref"), travelerId: me, hospitalId: HOSPITAL_A, doctorId: DOCTOR_A, status, reason: "Private reason" } });
  const signIn = (userId: string) => prisma.userSession.create({ data: { userId, tokenHash: uniqueEmail("hash"), expiresAt: new Date(Date.now() + 1e8) } });

  beforeEach(async () => { send.mockClear(); [me, other] = await Promise.all([person("features"), person("features")]); });
  afterEach(async () => {
    const ids = { in: [me, other] };
    await prisma.accessAuditLog.deleteMany({ where: { OR: [{ actorId: ids }, { resourceId: ids }] } });
    await prisma.review.deleteMany({ where: { travelerId: ids } });
    await prisma.consentHistory.deleteMany({ where: { consent: { patientId: ids } } });
    await prisma.consent.deleteMany({ where: { patientId: ids } });
    await prisma.appointment.deleteMany({ where: { travelerId: ids } });
    await prisma.supportTicket.deleteMany({ where: { userId: ids } });
    await prisma.user.deleteMany({ where: { id: ids } });
  });
  afterAll(async () => prisma.$disconnect());

  describe("phone notifications", () => {
    const token = () => `ExponentPushToken[${Math.random().toString(36).slice(2)}abcdefghij]`;
    it("sends no private details, and stops after sign-out", async () => {
      const session = await signIn(me);
      await push.register(me, session.id, { token: token() });
      const fetcher = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ data: [{ status: "ok" }] }));
      vi.stubGlobal("fetch", fetcher);
      const { id } = await visit("CONFIRMED");
      await notifications.appointmentChanged(id, "confirmed");
      await vi.waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
      const body = String(fetcher.mock.calls[0][1].body);
      expect(body).not.toMatch(/Harborview|Asha|Synthetic|Private|VG-/);
      await notifications.appointmentChanged(id, "requested");
      await notifications.updatePreferences(me, { phoneNotifications: false });
      await notifications.appointmentChanged(id, "rejected");
      expect(await notifications.preferences(me)).toEqual({ appointmentEmails: true, phoneNotifications: false });
      expect(fetcher).toHaveBeenCalledTimes(1);
      await prisma.userSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
      expect(await push.send(me, "appointment")).toBe("SKIPPED");
    });
    it("moves a shared phone to the new person and forgets removed apps", async () => {
      const phone = token();
      await push.register(me, (await signIn(me)).id, { token: phone });
      await push.register(other, (await signIn(other)).id, { token: phone });
      expect(await push.send(me, "appointment")).toBe("SKIPPED");
      vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: [{ status: "error", details: { error: "DeviceNotRegistered" } }] })));
      expect(await push.send(other, "appointment")).toBe("FAILED");
      expect(await prisma.pushDevice.count({ where: { userId: other } })).toBe(0);
      await expect(push.register(me, "x", { token: "https://evil.example" })).rejects.toMatchObject({ status: 400 });
    });
  });

  it("keeps a support conversation between its owner and support", async () => {
    const ticket = await prisma.supportTicket.create({ data: { userId: me, subject: "Help", messages: { create: { authorId: me, body: "Question" } } } });
    await expect(support.forTraveler(other, ticket.id)).rejects.toMatchObject(code("SUPPORT_TICKET_NOT_FOUND"));
    await expect(support.travelerReply(other, ticket.id, { message: "Hi" })).rejects.toMatchObject(code("SUPPORT_TICKET_NOT_FOUND"));
    const answered = await support.adminReply(other, ticket.id, { message: "Private answer" });
    expect(answered.status).toBe("WAITING");
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(JSON.stringify(send.mock.calls)).not.toContain("Private answer");
    const mine = await support.travelerReply(me, ticket.id, { message: "Thanks" });
    expect(mine.status).toBe("OPEN");
    expect(mine.messages.map((m) => m.isStaffReply)).toEqual([false, true, false]);
    await prisma.supportTicket.update({ where: { id: ticket.id }, data: { status: "CLOSED" } });
    await expect(support.travelerReply(me, ticket.id, { message: "More" })).rejects.toMatchObject(code("TICKET_CLOSED"));
    await expect(support.travelerReply(me, ticket.id, { message: " " })).rejects.toMatchObject({ status: 400 });
  });

  it("shows only chosen health card details, until stopped or out of time", async () => {
    const make = async (fields: string[]) => {
      // The link exists only inside the drawing, so catch the text as it is drawn.
      const create = vi.spyOn(QRCode, "create");
      await cards.create(me, { fields });
      const link = String(create.mock.calls.at(-1)![0]);
      create.mockRestore();
      return link.split("#health-card=")[1];
    };
    const first = await make(["language"]);
    expect(await cards.open({ token: first })).toEqual({ fullName: "Synthetic Person", language: "en", expiresAt: expect.any(String) });
    expect(await cards.status(me)).toMatchObject({ active: true, viewCount: 1 });
    const second = await make(["emergencyContact"]);
    await expect(cards.open({ token: first })).rejects.toMatchObject(code("HEALTH_CARD_ENDED"));
    expect(await cards.open({ token: second })).toMatchObject({ emergencyContact: { name: "Synthetic Friend" } });
    await prisma.healthCardShare.updateMany({ where: { userId: me }, data: { expiresAt: new Date(0) } });
    await expect(cards.open({ token: second })).rejects.toMatchObject(code("HEALTH_CARD_ENDED"));
    const third = await make([]);
    await cards.stop(me);
    await expect(cards.open({ token: third })).rejects.toMatchObject(code("HEALTH_CARD_ENDED"));
    await expect(cards.create(me, { fields: ["passwordHash"] })).rejects.toMatchObject({ status: 400 });
  });

  it("takes one review per completed visit and shows it only after a check", async () => {
    const waiting = await visit("REQUESTED");
    await expect(reviews.create(me, { appointmentId: waiting.id, rating: 5 })).rejects.toMatchObject(code("VISIT_NOT_COMPLETED"));
    const done = await visit("COMPLETED");
    await expect(reviews.create(other, { appointmentId: done.id, rating: 5 })).rejects.toMatchObject(code("VISIT_NOT_COMPLETED"));
    await expect(reviews.create(me, { appointmentId: done.id, rating: 6 })).rejects.toMatchObject({ status: 400 });
    const before = (await reviews.forHospital(HOSPITAL_A)).total;
    const { id } = await reviews.create(me, { appointmentId: done.id, rating: 4, comment: "Kind staff" });
    await expect(reviews.create(me, { appointmentId: done.id, rating: 1 })).rejects.toMatchObject(code("ALREADY_REVIEWED"));
    expect((await reviews.forHospital(HOSPITAL_A)).total).toBe(before);
    await reviews.decide(other, id, { status: "PUBLISHED" });
    await expect(reviews.decide(other, id, { status: "REJECTED" })).rejects.toMatchObject(code("NOT_WAITING_FOR_REVIEW"));
    const shown = (await reviews.forHospital(HOSPITAL_A)).items.find((item) => item.id === id);
    expect(shown).toEqual({ id, rating: 4, comment: "Kind staff" });
    await expect(reviews.remove(other, id)).rejects.toMatchObject(code("REVIEW_NOT_FOUND"));
    await reviews.remove(me, id);
  });

  it("copies only the person's own data and stops all sharing", async () => {
    await visit("CONFIRMED");
    await prisma.appointment.create({ data: { reference: "OTHER-PERSON", travelerId: other, hospitalId: HOSPITAL_A, doctorId: DOCTOR_A } }).catch(() => undefined);
    await prisma.consent.create({ data: { patientId: me, hospitalId: HOSPITAL_A, purpose: "Second opinion" } });
    const theirs = await prisma.consent.create({ data: { patientId: other, hospitalId: HOSPITAL_A, purpose: "Second opinion" } });
    const copy = JSON.stringify(await new DataExportService(prisma, limits).copy(me));
    expect(copy).toContain("Private reason");
    expect(copy).not.toMatch(/OTHER-PERSON|passwordHash|storageKey|tokenHash/);
    const consents = new ConsentsService(prisma);
    expect(await consents.revokeAll(me)).toEqual({ stopped: 1 });
    expect(await consents.revokeAll(me)).toEqual({ stopped: 0 });
    expect((await prisma.consent.findUniqueOrThrow({ where: { id: theirs.id } })).status).toBe("ACTIVE");
  });
});
