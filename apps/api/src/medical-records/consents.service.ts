import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { apiError } from "../appointments/api-error.js";
import { PrismaService } from "../database/prisma.service.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PURPOSES = ["Appointment preparation", "Care coordination", "Second opinion"];
const DURATION_HOURS = [24, 168, 720];
const HOSPITAL_ACTIONS: Record<string, string> = {
  READ_CONSENTED_RECORD_METADATA: "listed",
  DOWNLOAD_DOCUMENT: "downloaded",
};

const include = {
  hospital: { select: { id: true, name: true, city: true } },
  documents: { select: { document: { select: { id: true, title: true, deletedAt: true } } } },
} satisfies Prisma.ConsentInclude;
type ConsentRow = Prisma.ConsentGetPayload<{ include: typeof include }>;

@Injectable()
export class ConsentsService {
  constructor(private readonly prisma: PrismaService) {}

  /** A traveler can only share with hospitals they have an appointment with. */
  async recipients(patientId: string) {
    const items = await this.prisma.hospital.findMany({
      where: this.eligible(patientId),
      select: { id: true, name: true, city: true },
      orderBy: { name: "asc" },
    });
    return { items };
  }

  async list(patientId: string, page: number, limit: number) {
    const where = { patientId };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.consent.count({ where }),
      this.prisma.consent.findMany({ where, include, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit }),
    ]);
    return { items: rows.map((row) => this.view(row)), page, limit, total };
  }

  async get(patientId: string, id: string) {
    return this.view(await this.owned(patientId, id));
  }

  async grant(patientId: string, input: unknown) {
    const body = input && typeof input === "object" && !Array.isArray(input) ? (input as Record<string, unknown>) : {};
    const { hospitalId, documentIds, purpose, durationHours } = body;
    if (
      Object.keys(body).some((key) => !["hospitalId", "documentIds", "purpose", "durationHours"].includes(key)) ||
      typeof hospitalId !== "string" ||
      !UUID.test(hospitalId) ||
      !Array.isArray(documentIds) ||
      documentIds.length < 1 ||
      documentIds.length > 20 ||
      documentIds.some((id) => typeof id !== "string" || !UUID.test(id)) ||
      new Set(documentIds).size !== documentIds.length ||
      typeof purpose !== "string" ||
      !PURPOSES.includes(purpose) ||
      typeof durationHours !== "number" ||
      !DURATION_HOURS.includes(durationHours)
    ) {
      throw apiError(HttpStatus.BAD_REQUEST, "INVALID_CONSENT", "Choose a hospital, documents, a purpose and an end time.");
    }
    return this.prisma.$transaction(async (tx) => {
      const hospital = await tx.hospital.findFirst({ where: { id: hospitalId, ...this.eligible(patientId) }, select: { id: true } });
      if (!hospital) {
        throw apiError(HttpStatus.FORBIDDEN, "RECIPIENT_NOT_ALLOWED", "You can share only with a hospital you have an appointment with.");
      }
      const owned = await tx.medicalDocument.count({ where: { id: { in: documentIds }, ownerId: patientId, deletedAt: null } });
      if (owned !== documentIds.length) throw apiError(HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND", "Document not found.");
      const created = await tx.consent.create({
        data: {
          patientId,
          hospitalId,
          purpose,
          expiresAt: new Date(Date.now() + durationHours * 60 * 60 * 1000),
          documents: { create: documentIds.map((documentId) => ({ documentId })) },
          history: { create: { eventType: "GRANTED", actorId: patientId, details: { documentIds, durationHours } } },
        },
        include,
      });
      return this.view(created);
    });
  }

  async revoke(patientId: string, id: string) {
    await this.owned(patientId, id);
    return this.prisma.$transaction(async (tx) => {
      const changed = await tx.consent.updateMany({
        where: { id, patientId, status: "ACTIVE" },
        data: { status: "REVOKED", revokedAt: new Date() },
      });
      if (changed.count === 1) await tx.consentHistory.create({ data: { consentId: id, eventType: "REVOKED", actorId: patientId } });
      return this.view(await tx.consent.findUniqueOrThrow({ where: { id }, include }));
    });
  }

  /** Stops every current share at once. */
  async revokeAll(patientId: string) {
    return this.prisma.$transaction(async (tx) => {
      const active = await tx.consent.findMany({ where: { patientId, status: "ACTIVE" }, select: { id: true } });
      const stopped = [];
      for (const { id } of active) {
        const changed = await tx.consent.updateMany({ where: { id, status: "ACTIVE" }, data: { status: "REVOKED", revokedAt: new Date() } });
        if (changed.count === 1) stopped.push(id);
      }
      await tx.consentHistory.createMany({ data: stopped.map((consentId) => ({ consentId, eventType: "REVOKED", actorId: patientId })) });
      return { stopped: stopped.length };
    });
  }

  async accessLog(patientId: string, id: string, page: number, limit: number) {
    await this.owned(patientId, id);
    const where = { consentId: id, action: { in: Object.keys(HOSPITAL_ACTIONS) } };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.accessAuditLog.count({ where }),
      this.prisma.accessAuditLog.findMany({
        where,
        select: { action: true, createdAt: true, document: { select: { title: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      items: rows.map((row) => ({
        action: HOSPITAL_ACTIONS[row.action],
        documentTitle: row.document?.title ?? null,
        at: row.createdAt.toISOString(),
      })),
      page,
      limit,
      total,
    };
  }

  private eligible(patientId: string): Prisma.HospitalWhereInput {
    return {
      verificationStatus: "VERIFIED",
      appointments: { some: { travelerId: patientId, status: { in: ["REQUESTED", "CONFIRMED", "COMPLETED"] } } },
    };
  }

  private async owned(patientId: string, id: string) {
    const consent = await this.prisma.consent.findFirst({ where: { id, patientId }, include });
    if (!consent) throw apiError(HttpStatus.NOT_FOUND, "CONSENT_NOT_FOUND", "Sharing record not found.");
    return consent;
  }

  private view(row: ConsentRow) {
    const expired = row.expiresAt !== null && row.expiresAt <= new Date();
    return {
      id: row.id,
      hospital: row.hospital,
      purpose: row.purpose,
      status: row.status === "ACTIVE" && expired ? "expired" : row.status.toLowerCase(),
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt?.toISOString() ?? null,
      revokedAt: row.revokedAt?.toISOString() ?? null,
      documents: row.documents.filter(({ document }) => !document.deletedAt).map(({ document }) => ({ id: document.id, title: document.title })),
    };
  }
}
