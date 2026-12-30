import { HttpStatus, Injectable } from "@nestjs/common";
import type { MedicalDocument } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { apiError } from "../appointments/api-error.js";
import { RateLimiter, UPLOADS_PER_USER } from "../common/rate-limiter.service.js";
import { PrismaService } from "../database/prisma.service.js";
import { detectFileType, MAX_FILE_BYTES } from "./file-type.js";
import { pdfProblem } from "./pdf-safety.js";
import { StorageService } from "./storage.service.js";
import { VirusScanner } from "./virus-scanner.service.js";

export const DOCUMENT_CATEGORIES = ["lab-report", "prescription", "imaging", "visit-summary", "insurance", "other"];
const MAX_DOCUMENTS = 50;

export interface UploadedFileData {
  buffer: Buffer;
  size: number;
}

@Injectable()
export class MedicalDocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly limits: RateLimiter,
    private readonly scanner: VirusScanner,
  ) {}

  async list(ownerId: string, page: number, limit: number) {
    const where = { ownerId, deletedAt: null };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.medicalDocument.count({ where }),
      this.prisma.medicalDocument.findMany({
        where,
        orderBy: { uploadedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { items: rows.map((row) => this.view(row)), page, limit, total };
  }

  async get(ownerId: string, id: string) {
    return this.view(await this.owned(ownerId, id));
  }

  async upload(ownerId: string, file: UploadedFileData | undefined, input: Record<string, unknown>) {
    const title = this.title(input.title);
    const category = this.category(input.category);
    if (!file || file.size === 0) throw this.invalid("FILE_REQUIRED", "Choose a file to upload.");
    if (file.size > MAX_FILE_BYTES) throw this.invalid("FILE_TOO_LARGE", "The file must be 10 MB or smaller.");
    const type = detectFileType(file.buffer);
    if (!type) throw this.invalid("FILE_TYPE_NOT_ALLOWED", "Only PDF, JPG and PNG files can be added.");
    await this.limits.hit(UPLOADS_PER_USER, ownerId);
    const problem = type.extension === "pdf" ? pdfProblem(file.buffer) : null;
    if (problem === "LOCKED") throw this.invalid("FILE_LOCKED", "This PDF has a password, so it cannot be checked. Save a copy without the password and add that.");
    if (problem) throw this.invalid("FILE_UNSAFE", "This PDF has scripts or attached files inside, which can be harmful. Print it to a new PDF, or take a photo, and add that.");
    if ((await this.prisma.medicalDocument.count({ where: { ownerId, deletedAt: null } })) >= MAX_DOCUMENTS) {
      throw apiError(HttpStatus.CONFLICT, "LOCKER_FULL", `Your Medical Locker can hold ${MAX_DOCUMENTS} documents.`);
    }
    const virusScannedAt = await this.scanner.check(file.buffer);
    // The key holds no name, email or file name, because keys can appear in storage logs.
    const storageKey = `medical/${randomUUID()}`;
    await this.storage.put(storageKey, file.buffer, type.mimeType);
    try {
      const saved = await this.prisma.$transaction(async (tx) => {
        // Waits for, and then respects, an account deletion that is in progress.
        const [owner] = await tx.$queryRaw<Array<{ status: string }>>`
          SELECT "status"::text AS "status" FROM "users" WHERE "id" = ${ownerId}::uuid FOR SHARE`;
        if (owner?.status !== "ACTIVE") throw apiError(HttpStatus.UNAUTHORIZED, "AUTHENTICATION_REQUIRED", "Authentication is required");
        return tx.medicalDocument.create({
          data: {
            ownerId,
            title,
            category,
            storageKey,
            mimeType: type.mimeType,
            sizeBytes: file.size,
            virusScannedAt,
            auditLogs: {
              create: { actorId: ownerId, resourceType: "medical_document", action: "UPLOAD_DOCUMENT" },
            },
          },
        });
      });
      return this.view(saved);
    } catch (error) {
      await this.storage.remove(storageKey).catch(() => undefined);
      throw error;
    }
  }

  async update(ownerId: string, id: string, input: unknown) {
    const body = input && typeof input === "object" && !Array.isArray(input) ? (input as Record<string, unknown>) : {};
    const keys = Object.keys(body);
    if (keys.length === 0 || keys.some((key) => !["title", "category"].includes(key))) {
      throw this.invalid("VALIDATION_ERROR", "The document update is invalid.");
    }
    await this.owned(ownerId, id);
    return this.view(
      await this.prisma.medicalDocument.update({
        where: { id },
        data: {
          ...("title" in body ? { title: this.title(body.title) } : {}),
          ...("category" in body ? { category: this.category(body.category) } : {}),
        },
      }),
    );
  }

  /** The file goes first: if that fails nothing is marked deleted, and the traveler can retry. */
  async remove(ownerId: string, id: string) {
    const document = await this.owned(ownerId, id);
    await this.storage.remove(document.storageKey);
    await this.prisma.medicalDocument.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        auditLogs: { create: { actorId: ownerId, resourceType: "medical_document", resourceId: id, action: "DELETE_DOCUMENT" } },
      },
    });
  }

  async ownerDownload(ownerId: string, id: string) {
    const document = await this.owned(ownerId, id);
    return this.link(document, ownerId, null);
  }

  /** Checks the grant on every request, so revoking or expiry takes effect straight away. */
  async sharedDownload(staffId: string, hospitalId: string, id: string) {
    const now = new Date();
    const consent = await this.prisma.consent.findFirst({
      where: {
        status: "ACTIVE",
        startsAt: { lte: now },
        AND: [
          { OR: [{ hospitalId }, { recipientId: staffId }] },
          { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        ],
        documents: { some: { documentId: id, document: { deletedAt: null } } },
      },
      select: { id: true, documents: { where: { documentId: id }, select: { document: true } } },
    });
    if (!consent) throw this.notFound();
    return this.link(consent.documents[0].document, staffId, consent.id);
  }

  private async link(document: MedicalDocument, actorId: string, consentId: string | null) {
    // Logged before the link exists: access that cannot be recorded is not given.
    await this.prisma.accessAuditLog.create({
      data: {
        actorId,
        resourceType: "medical_document",
        resourceId: document.id,
        documentId: document.id,
        consentId,
        action: "DOWNLOAD_DOCUMENT",
      },
    });
    const extension = document.mimeType === "application/pdf" ? "pdf" : document.mimeType === "image/png" ? "png" : "jpg";
    const base = document.title.replace(/\.(pdf|png|jpe?g)$/i, "");
    return this.storage.downloadLink(document.storageKey, `${base}.${extension}`);
  }

  private async owned(ownerId: string, id: string) {
    const document = await this.prisma.medicalDocument.findFirst({ where: { id, ownerId, deletedAt: null } });
    if (!document) throw this.notFound();
    return document;
  }

  private view(row: MedicalDocument) {
    return {
      id: row.id,
      title: row.title,
      category: row.category,
      mimeType: row.mimeType,
      sizeBytes: Number(row.sizeBytes),
      documentDate: row.documentDate?.toISOString().slice(0, 10) ?? null,
      notes: row.notes,
      virusScanned: row.virusScannedAt !== null,
      uploadedAt: row.uploadedAt.toISOString(),
    };
  }

  private title(value: unknown): string {
    // Control characters could break the download header or a page.
    const title = typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").trim() : "";
    if (!title || title.length > 150) throw this.invalid("VALIDATION_ERROR", "Enter a document name of up to 150 characters.");
    return title;
  }

  private category(value: unknown): string {
    if (typeof value !== "string" || !DOCUMENT_CATEGORIES.includes(value)) {
      throw this.invalid("VALIDATION_ERROR", "Choose a valid document category.");
    }
    return value;
  }

  private invalid(code: string, message: string) {
    return apiError(HttpStatus.BAD_REQUEST, code, message);
  }

  private notFound() {
    return apiError(HttpStatus.NOT_FOUND, "DOCUMENT_NOT_FOUND", "Document not found.");
  }
}
