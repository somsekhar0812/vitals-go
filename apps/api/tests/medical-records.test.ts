import { DOCTOR_A, HOSPITAL_A, HOSPITAL_B, integration, uniqueEmail } from "./integration.js";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { RateLimiter } from "../src/common/rate-limiter.service.js";
import { PrismaService } from "../src/database/prisma.service.js";
import { ConsentsService } from "../src/medical-records/consents.service.js";
import { detectFileType, MAX_FILE_BYTES } from "../src/medical-records/file-type.js";
import { MedicalDocumentsService } from "../src/medical-records/medical-documents.service.js";
import { SharedRecordsController } from "../src/medical-records/medical-records.controller.js";
import { VirusScanner } from "../src/medical-records/virus-scanner.service.js";
import type { StorageService } from "../src/medical-records/storage.service.js";

const PDF = Buffer.from("%PDF-1.7 synthetic test file");
const pdf = { buffer: PDF, size: PDF.length };
const prisma = new PrismaService();
const files = new Map<string, Buffer>();
const storage = {
  put: vi.fn(async (key: string, body: Buffer) => void files.set(key, body)),
  remove: vi.fn(async (key: string) => void files.delete(key)),
  downloadLink: vi.fn(async (key: string) => ({ url: `https://files.example/${key}`, expiresAt: "" })),
};
const documents = new MedicalDocumentsService(prisma, storage as unknown as StorageService, new RateLimiter(prisma), new VirusScanner());
const consents = new ConsentsService(prisma);
const shared = new SharedRecordsController(documents);
const code = (value: string) => ({ response: { code: value } });
const meta = { title: "Blood test", category: "lab-report" };

it("recognises files by content, not by name", () => {
  expect(detectFileType(PDF)?.mimeType).toBe("application/pdf");
  expect(detectFileType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.mimeType).toBe("image/jpeg");
  expect(detectFileType(Buffer.from("<html><script>"))).toBeNull();
  expect(detectFileType(Buffer.from("MZ program"))).toBeNull();
});

describe.skipIf(!integration)("Medical Locker", () => {
  let owner: string;
  let stranger: string;
  let clinician: string;
  const user = async (name: string) => (await prisma.user.create({ data: { email: uniqueEmail(`records-${name}`) } })).id;
  const book = (travelerId: string, status: "CONFIRMED" | "CANCELLED") =>
    prisma.appointment.create({
      data: { reference: uniqueEmail("ref"), travelerId, hospitalId: HOSPITAL_A, doctorId: DOCTOR_A, status },
    });
  const staff = (role: "CLINICIAN" | "STAFF", hospitalId = HOSPITAL_A) => ({
    user: { id: clinician, sessionId: "s", platformRole: "TRAVELER" as const, memberships: [{ role, hospitalId, accommodationId: null }] },
  });
  const grant = (documentId: string, hospitalId = HOSPITAL_A) =>
    consents.grant(owner, { hospitalId, documentIds: [documentId], purpose: "Second opinion", durationHours: 24 });

  beforeAll(async () => prisma.$connect());
  beforeEach(async () => {
    [owner, stranger, clinician] = await Promise.all([user("owner"), user("stranger"), user("clinician")]);
    await book(owner, "CONFIRMED");
  });
  afterEach(async () => {
    const ids = { in: [owner, stranger, clinician] };
    await prisma.accessAuditLog.deleteMany({ where: { actorId: ids } });
    await prisma.consentHistory.deleteMany({ where: { consent: { patientId: ids } } });
    await prisma.consent.deleteMany({ where: { patientId: ids } });
    await prisma.medicalDocument.deleteMany({ where: { ownerId: ids } });
    await prisma.appointment.deleteMany({ where: { travelerId: ids } });
    await prisma.user.deleteMany({ where: { id: ids } });
    files.clear();
  });
  afterAll(async () => prisma.$disconnect());

  it("rejects unsafe, empty and oversized files before storing anything", async () => {
    storage.put.mockClear();
    const html = Buffer.from("<html></html>");
    await expect(documents.upload(owner, { buffer: html, size: html.length }, { ...meta, title: "scan.pdf" })).rejects.toMatchObject(code("FILE_TYPE_NOT_ALLOWED"));
    await expect(documents.upload(owner, undefined, meta)).rejects.toMatchObject(code("FILE_REQUIRED"));
    await expect(documents.upload(owner, { buffer: PDF, size: MAX_FILE_BYTES + 1 }, meta)).rejects.toMatchObject(code("FILE_TOO_LARGE"));
    await expect(documents.upload(owner, pdf, { ...meta, category: "nope" })).rejects.toMatchObject({ status: 400 });
    expect(storage.put).not.toHaveBeenCalled();
  });

  it("keeps documents private to their owner", async () => {
    const saved = await documents.upload(owner, pdf, meta);
    expect(saved).not.toHaveProperty("storageKey");
    expect([...files.keys()][0]).not.toContain(owner);
    expect((await documents.list(stranger, 1, 20)).total).toBe(0);
    for (const attempt of [
      () => documents.get(stranger, saved.id),
      () => documents.update(stranger, saved.id, { title: "x" }),
      () => documents.ownerDownload(stranger, saved.id),
      () => documents.remove(stranger, saved.id),
    ]) await expect(attempt()).rejects.toMatchObject({ status: 404 });
    await expect(consents.grant(stranger, { hospitalId: HOSPITAL_A, documentIds: [saved.id], purpose: "Second opinion", durationHours: 24 })).rejects.toThrow();
    expect(files.size).toBe(1);
  });

  it("removes the stored file, and keeps the record if storage fails", async () => {
    const saved = await documents.upload(owner, pdf, meta);
    await grant(saved.id);
    storage.remove.mockRejectedValueOnce(new Error("storage down"));
    await expect(documents.remove(owner, saved.id)).rejects.toThrow();
    expect((await documents.list(owner, 1, 20)).total).toBe(1);
    await documents.remove(owner, saved.id);
    expect(files.size).toBe(0);
    await expect(shared.download(staff("CLINICIAN"), saved.id)).rejects.toMatchObject({ status: 404 });
  });

  it("shares only with hospitals the traveler has an appointment with", async () => {
    const saved = await documents.upload(owner, pdf, meta);
    expect((await consents.recipients(owner)).items.map((item) => item.id)).toEqual([HOSPITAL_A]);
    await expect(grant(saved.id, HOSPITAL_B)).rejects.toMatchObject(code("RECIPIENT_NOT_ALLOWED"));
    await book(stranger, "CANCELLED");
    expect((await consents.recipients(stranger)).items).toEqual([]);
  });

  it("lets only clinical staff of that hospital download, and logs it for the traveler", async () => {
    const saved = await documents.upload(owner, pdf, meta);
    const other = await documents.upload(owner, pdf, { ...meta, title: "Not shared" });
    await expect(shared.download(staff("CLINICIAN"), saved.id)).rejects.toMatchObject({ status: 404 });
    const consent = await grant(saved.id);
    expect((await shared.download(staff("CLINICIAN"), saved.id)).url).toContain("https://");
    await expect(shared.download(staff("CLINICIAN"), other.id)).rejects.toMatchObject({ status: 404 });
    await expect(shared.download(staff("CLINICIAN", HOSPITAL_B), saved.id)).rejects.toMatchObject({ status: 404 });
    expect(() => shared.download(staff("STAFF"), saved.id)).toThrow(expect.objectContaining({ status: 403 }));
    const log = await consents.accessLog(owner, consent.id, 1, 20);
    expect(log.items).toEqual([expect.objectContaining({ action: "downloaded", documentTitle: "Blood test" })]);
    await expect(consents.accessLog(stranger, consent.id, 1, 20)).rejects.toMatchObject({ status: 404 });
  });

  it("stops access straight away when revoked or expired", async () => {
    const saved = await documents.upload(owner, pdf, meta);
    const first = await grant(saved.id);
    await expect(consents.revoke(stranger, first.id)).rejects.toMatchObject({ status: 404 });
    expect((await consents.revoke(owner, first.id)).status).toBe("revoked");
    await expect(shared.download(staff("CLINICIAN"), saved.id)).rejects.toMatchObject({ status: 404 });
    const second = await grant(saved.id);
    await prisma.consent.update({ where: { id: second.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await consents.get(owner, second.id)).status).toBe("expired");
    await expect(shared.download(staff("CLINICIAN"), saved.id)).rejects.toMatchObject({ status: 404 });
  });
});
