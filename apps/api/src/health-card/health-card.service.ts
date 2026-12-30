import { HttpStatus, Injectable } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import { apiError } from "../appointments/api-error.js";
import { drawQr } from "../common/qr.js";
import { PrismaService } from "../database/prisma.service.js";

const FIELDS = ["dateOfBirth", "language", "emergencyContact"];
const LIFETIME_MS = 15 * 60 * 1000;
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/**
 * The QR code holds only a random link, never personal details. The link works
 * for 15 minutes and never gives access to medical documents.
 */
@Injectable()
export class HealthCardService {
  private readonly appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, input: unknown) {
    const fields = input && typeof input === "object" ? (input as Record<string, unknown>).fields : undefined;
    if (!Array.isArray(fields) || fields.some((field) => !FIELDS.includes(field)) || new Set(fields).size !== fields.length) {
      throw apiError(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Choose which details to show.");
    }
    if (!(await this.prisma.travelerProfile.count({ where: { userId } }))) {
      throw apiError(HttpStatus.CONFLICT, "PROFILE_NEEDED", "Add your name to your profile first.");
    }
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + LIFETIME_MS);
    await this.prisma.$transaction([
      this.prisma.healthCardShare.deleteMany({ where: { userId } }),
      this.prisma.healthCardShare.create({ data: { userId, tokenHash: hash(token), fields, expiresAt } }),
      this.prisma.accessAuditLog.create({ data: { actorId: userId, resourceType: "health_card", resourceId: userId, action: "CREATE_HEALTH_CARD_QR", metadata: { fields } } }),
    ]);
    // After # in the link, so it is never sent to a server or saved in its logs.
    return { qr: drawQr(`${this.appUrl}/#health-card=${token}`), expiresAt: expiresAt.toISOString() };
  }

  async status(userId: string) {
    const share = await this.prisma.healthCardShare.findFirst({ where: { userId, expiresAt: { gt: new Date() } } });
    if (!share) return { active: false, viewCount: 0, lastViewedAt: null, expiresAt: null };
    return { active: true, viewCount: share.viewCount, lastViewedAt: share.lastViewedAt?.toISOString() ?? null, expiresAt: share.expiresAt.toISOString() };
  }

  async stop(userId: string): Promise<void> {
    await this.prisma.healthCardShare.deleteMany({ where: { userId } });
  }

  async open(input: unknown) {
    const token = input && typeof input === "object" ? (input as Record<string, unknown>).token : undefined;
    if (typeof token !== "string" || !/^[\w-]{43}$/.test(token)) throw this.ended();
    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      const opened = await tx.healthCardShare.updateMany({
        where: { tokenHash: hash(token), expiresAt: { gt: now }, user: { status: "ACTIVE" } },
        data: { viewCount: { increment: 1 }, lastViewedAt: now },
      });
      if (opened.count !== 1) throw this.ended();
      const share = await tx.healthCardShare.findUniqueOrThrow({
        where: { tokenHash: hash(token) },
        select: { userId: true, fields: true, expiresAt: true, user: { select: { profile: true } } },
      });
      const profile = share.user.profile;
      if (!profile) throw this.ended();
      await tx.accessAuditLog.create({ data: { resourceType: "health_card", resourceId: share.userId, action: "OPEN_HEALTH_CARD_QR" } });
      const shows = (field: string) => share.fields.includes(field);
      return {
        fullName: profile.fullName,
        ...(shows("dateOfBirth") ? { dateOfBirth: profile.dateOfBirth?.toISOString().slice(0, 10) ?? null } : {}),
        ...(shows("language") ? { language: profile.language } : {}),
        ...(shows("emergencyContact") ? { emergencyContact: { name: profile.emergencyContactName, phone: profile.emergencyContactPhone } } : {}),
        expiresAt: share.expiresAt.toISOString(),
      };
    });
  }

  private ended() {
    return apiError(HttpStatus.NOT_FOUND, "HEALTH_CARD_ENDED", "This health card has ended. Ask the person to show a new code.");
  }
}
