import { HOSPITAL_A, HOSPITAL_B, integration, uniqueEmail } from "./integration.js";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppointmentsService } from "../src/appointments/appointments.service.js";
import { PrismaService } from "../src/database/prisma.service.js";
import { DoctorsService } from "../src/doctors/doctors.service.js";
import { DoctorReviewController, HospitalDoctorsController } from "../src/hospital-doctors/hospital-doctors.controller.js";
import { HospitalDoctorsService } from "../src/hospital-doctors/hospital-doctors.service.js";
import { HprRegistryAdapter } from "../src/hospital-doctors/hpr-registry.adapter.js";
import { planSlots, SlotsService } from "../src/hospital-doctors/slots.service.js";
import type { NotificationsService } from "../src/notifications/notifications.service.js";

const code = (value: string) => ({ response: { code: value } });
const plan = { from: "2027-03-01", to: "2027-03-07", weekdays: [1, 3], startTime: "09:00", endTime: "10:00", slotMinutes: 30 };
const now = new Date("2027-01-01T00:00:00Z");

describe("appointment time planning", () => {
  it("uses Indian time and only the chosen weekdays", () => {
    expect(planSlots(plan, now).map((slot) => slot.startsAt.toISOString())).toEqual([
      "2027-03-01T03:30:00.000Z", "2027-03-01T04:00:00.000Z", "2027-03-03T03:30:00.000Z", "2027-03-03T04:00:00.000Z",
    ]);
  });

  it("leaves out past times and part appointments, and rejects bad input", () => {
    expect(planSlots({ ...plan, endTime: "09:50" }, now)).toHaveLength(2);
    expect(planSlots(plan, new Date("2027-03-03T03:45:00Z"))).toHaveLength(1);
    for (const bad of [{ to: "2027-02-01" }, { from: "2027-02-30" }, { to: "2027-06-30" }, { weekdays: [] }, { weekdays: [7] }, { slotMinutes: 0 }, { startTime: "25:00" }, { endTime: "09:00" }]) {
      expect(() => planSlots({ ...plan, ...bad }, now)).toThrow();
    }
  });
});

describe("government registry connection", () => {
  let server: Server;
  let answer: { status: number; body: unknown };
  let sessions: number;
  beforeEach(async () => {
    sessions = 0;
    server = createServer((request, response) => {
      const session = request.url === "/session";
      if (session) sessions += 1;
      const { status, body } = session ? { status: 200, body: { accessToken: "token", expiresIn: 600 } } : answer;
      response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    for (const [key, value] of Object.entries({ SESSION_URL: `${base}/session`, LOOKUP_URL: `${base}/doctor/{hprId}`, CLIENT_ID: "id", CLIENT_SECRET: "secret" })) vi.stubEnv(`HPR_${key}`, value);
  });
  afterEach(() => { vi.unstubAllEnvs(); server.close(); });
  const good = { hprId: "asha@hpr", name: "Asha Test", registrationNumber: "12345", medicalCouncil: "Test Council" };

  it("reads a complete answer and reuses its session", async () => {
    const registry = new HprRegistryAdapter();
    answer = { status: 200, body: good };
    expect(await registry.lookup("asha@hpr")).toMatchObject(good);
    await registry.lookup("asha@hpr");
    expect(sessions).toBe(1);
  });

  it("refuses answers that are incomplete, for someone else, missing or failing", async () => {
    const registry = new HprRegistryAdapter();
    for (const body of [{ ...good, registrationNumber: undefined }, { ...good, hprId: "other@hpr" }, [], null]) {
      answer = { status: 200, body };
      await expect(registry.lookup("asha@hpr")).rejects.toMatchObject(code("REGISTRY_UNAVAILABLE"));
    }
    answer = { status: 404, body: {} };
    await expect(registry.lookup("asha@hpr")).rejects.toMatchObject(code("REGISTRY_DOCTOR_NOT_FOUND"));
    answer = { status: 500, body: good };
    await expect(registry.lookup("asha@hpr")).rejects.toMatchObject(code("REGISTRY_UNAVAILABLE"));
  });

  it("is off without settings", async () => {
    vi.stubEnv("HPR_CLIENT_SECRET", "");
    await expect(new HprRegistryAdapter().lookup("asha@hpr")).rejects.toMatchObject(code("REGISTRY_NOT_CONFIGURED"));
  });
});

describe.skipIf(!integration)("hospital doctors and appointment times", () => {
  const prisma = new PrismaService();
  const lookup = vi.fn();
  const doctors = new HospitalDoctorsService(prisma, { configured: true, lookup } as unknown as HprRegistryAdapter);
  const slots = new SlotsService(prisma, doctors);
  const portal = new HospitalDoctorsController(doctors, slots);
  const admin = new DoctorReviewController(doctors);
  const directory = new DoctorsService(prisma);
  const bookings = new AppointmentsService(prisma, { appointmentChanged: vi.fn() } as unknown as NotificationsService);
  let userId: string;
  let specialtyId: string;
  let run: string;
  const as = (role: "MANAGER" | "CLINICIAN", hospitalId = HOSPITAL_A, platformRole: "TRAVELER" | "ADMIN" = "TRAVELER") => ({
    user: { id: userId, sessionId: "s", platformRole, memberships: [{ role, hospitalId, accommodationId: null }] },
  });
  const manager = () => as("MANAGER");
  const operator = () => as("MANAGER", HOSPITAL_A, "ADMIN");
  const details = () => ({ name: "Dr. Test Onboarding", qualifications: "MBBS", registrationNumber: run, medicalCouncil: "Test Council", specialtyId });
  const day = new Date(Date.now() + 40 * 86_400_000).toISOString().slice(0, 10);
  const oneDay = { from: day, to: day, weekdays: [0, 1, 2, 3, 4, 5, 6], startTime: "09:00", endTime: "11:00", slotMinutes: 30 };

  beforeAll(async () => {
    await prisma.$connect();
    specialtyId = (await prisma.specialty.findFirstOrThrow({ where: { name: "Neurology" } })).id;
  });
  beforeEach(async () => {
    run = uniqueEmail("reg").slice(0, 40);
    userId = (await prisma.user.create({ data: { email: uniqueEmail("onboarding") } })).id;
  });
  afterEach(async () => {
    await prisma.appointment.deleteMany({ where: { travelerId: userId } });
    await prisma.accessAuditLog.deleteMany({ where: { actorId: userId } });
    await prisma.doctor.deleteMany({ where: { name: { contains: "Test Onboarding" } } });
    await prisma.hospitalService.deleteMany({ where: { hospitalId: HOSPITAL_A, name: "Neurology" } });
    await prisma.user.delete({ where: { id: userId } });
  });
  afterAll(async () => prisma.$disconnect());

  it("keeps a new doctor hidden and unbookable until VitalsGo approves", async () => {
    const added = await portal.create(manager(), details());
    expect(added).toMatchObject({ status: "PENDING", source: "hospital" });
    await portal.addSlots(manager(), added.id, oneDay);
    const [slot] = (await portal.listSlots(manager(), added.id, day)).items;
    const booking = { doctorId: added.id, slotId: slot.id, date: day };
    await expect(directory.getById(added.id)).rejects.toMatchObject({ status: 404 });
    await expect(bookings.create(userId, booking)).rejects.toMatchObject(code("SLOT_UNAVAILABLE"));
    expect(() => admin.review(manager(), added.id, { status: "VERIFIED" })).toThrow(expect.objectContaining({ status: 403 }));
    await admin.review(operator(), added.id, { status: "VERIFIED" });
    expect((await directory.getById(added.id)).name).toBe("Dr. Test Onboarding");
    expect((await bookings.create(userId, booking)).status).toBe("requested");
    await portal.update(manager(), added.id, { isListed: false });
    await expect(directory.getById(added.id)).rejects.toMatchObject({ status: 404 });
  });

  it("lets only managers of that hospital make changes", async () => {
    const added = await portal.create(manager(), details());
    expect(() => portal.create(as("CLINICIAN"), details())).toThrow(expect.objectContaining({ status: 403 }));
    const outsider = as("MANAGER", HOSPITAL_B);
    for (const attempt of [
      () => portal.update(outsider, added.id, { isListed: false }),
      () => portal.addSlots(outsider, added.id, oneDay),
      () => portal.listSlots(outsider, added.id, day),
      () => portal.closeSlots(outsider, added.id, { slotIds: [added.id] }),
    ]) await expect(attempt()).rejects.toMatchObject({ status: 404 });
    await expect(portal.create(manager(), details())).rejects.toMatchObject(code("DOCTOR_ALREADY_ADDED"));
  });

  it("asks for a new review when identity details change, but not for the fee", async () => {
    const added = await portal.create(manager(), details());
    await admin.review(operator(), added.id, { status: "VERIFIED" });
    expect((await portal.update(manager(), added.id, { consultationFee: "900" })).status).toBe("VERIFIED");
    expect((await portal.update(manager(), added.id, { name: "Dr. Renamed Test Onboarding" })).status).toBe("PENDING");
    await expect(portal.update(manager(), added.id, { status: "VERIFIED" })).rejects.toMatchObject({ status: 400 });
  });

  it("takes identity from the registry, not from the hospital", async () => {
    const found = { hprId: run, name: "Registry Test Onboarding", qualifications: "MD", registrationNumber: `R${run}`, medicalCouncil: "Test Council" };
    lookup.mockResolvedValue(found);
    await expect(portal.create(manager(), { hprId: run, name: "Someone Else", specialtyId })).rejects.toMatchObject({ status: 400 });
    const added = await portal.create(manager(), { hprId: run, specialtyId });
    expect(added).toMatchObject({ name: found.name, source: "government_registry", status: "PENDING" });
    await expect(portal.update(manager(), added.id, { name: "Changed" })).rejects.toMatchObject(code("REGISTRY_DETAILS_LOCKED"));
  });

  it("links a typed-in doctor only when the registration number matches", async () => {
    const added = await portal.create(manager(), details());
    const found = { hprId: run, name: "Test Onboarding", qualifications: null, medicalCouncil: "Test Council" };
    lookup.mockResolvedValue({ ...found, registrationNumber: "different" });
    await expect(portal.link(manager(), added.id, { hprId: run })).rejects.toMatchObject(code("REGISTRATION_MISMATCH"));
    lookup.mockResolvedValue({ ...found, registrationNumber: run.toUpperCase() });
    expect(await portal.link(manager(), added.id, { hprId: run })).toMatchObject({ source: "government_registry", qualifications: "MBBS" });
  });

  it("skips overlapping times, keeps booked ones and reopens closed ones", async () => {
    const added = await portal.create(manager(), details());
    await admin.review(operator(), added.id, { status: "VERIFIED" });
    const both = await Promise.all([portal.addSlots(manager(), added.id, oneDay), portal.addSlots(manager(), added.id, oneDay)]);
    expect(both.map((result) => result.added).sort()).toEqual([0, 4]);
    expect(await portal.addSlots(manager(), added.id, { ...oneDay, startTime: "10:45", endTime: "12:15", slotMinutes: 45 })).toEqual({ added: 1, skipped: 1 });
    const { items } = await portal.listSlots(manager(), added.id, day);
    await bookings.create(userId, { doctorId: added.id, slotId: items[0].id, date: day });
    const slotIds = items.map((slot) => slot.id);
    expect(await portal.closeSlots(manager(), added.id, { slotIds })).toEqual({ closed: 4, notClosed: 1 });
    expect((await portal.listSlots(manager(), added.id, day)).items.map((slot) => slot.status)).toEqual(["booked"]);
    expect(await portal.addSlots(manager(), added.id, oneDay)).toEqual({ added: 3, skipped: 1 });
  });

  it("calls a visit confirmed only for a real hospital, and labels samples", async () => {
    const hospital = await prisma.hospital.create({
      data: { name: "Real Test Onboarding Hospital", address: "1 Test Road", city: "Pune", country: "India", verificationStatus: "VERIFIED" },
    });
    try {
      const at = (hospitalId: string, role: "MANAGER") => as(role, hospitalId);
      const view = async (hospitalId: string) => {
        const added = await portal.create(at(hospitalId, "MANAGER"), { ...details(), registrationNumber: `${run}-${hospitalId.slice(0, 4)}` });
        await admin.review(operator(), added.id, { status: "VERIFIED" });
        const appointment = await prisma.appointment.create({
          data: { reference: uniqueEmail("ref"), travelerId: userId, hospitalId, doctorId: added.id, status: "CONFIRMED",
            slotId: (await prisma.appointmentSlot.create({ data: { doctorId: added.id, startsAt: new Date(Date.now() + 9e8), endsAt: new Date(Date.now() + 9.1e8), timezone: "Asia/Kolkata", status: "BOOKED" } })).id },
        });
        return { booking: await bookings.getById(userId, appointment.id), doctor: await directory.getById(added.id) };
      };
      const real = await view(hospital.id);
      expect(real.booking).toMatchObject({ source: "hospital", confirmationStatus: "confirmed" });
      expect(real.doctor.isDemo).toBe(false);
      const sample = await view(HOSPITAL_A);
      expect(sample.booking).toMatchObject({ source: "synthetic-demo", confirmationStatus: "confirmed_by_hospital_staff" });
      expect(sample.doctor.isDemo).toBe(true);
    } finally {
      await prisma.appointment.deleteMany({ where: { travelerId: userId } });
      await prisma.hospital.delete({ where: { id: hospital.id } });
    }
  });
});
