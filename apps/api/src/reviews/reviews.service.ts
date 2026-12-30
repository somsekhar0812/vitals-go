import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { apiError } from "../appointments/api-error.js";
import { PrismaService } from "../database/prisma.service.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_COMMENT = 1000;

/** Only someone whose visit the hospital marked completed can review it, once. VitalsGo checks each review before it is shown. */
@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(travelerId: string, input: unknown) {
    const body = input && typeof input === "object" && !Array.isArray(input) ? (input as Record<string, unknown>) : {};
    const { appointmentId, rating, comment } = body;
    if (
      Object.keys(body).some((key) => !["appointmentId", "rating", "comment"].includes(key)) ||
      typeof appointmentId !== "string" || !UUID.test(appointmentId) ||
      typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
      (comment !== undefined && (typeof comment !== "string" || comment.length > MAX_COMMENT))
    ) {
      throw apiError(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", `Choose 1 to 5 stars. Your comment can be up to ${MAX_COMMENT} characters.`);
    }
    const visit = await this.prisma.appointment.findFirst({ where: { id: appointmentId, travelerId, status: "COMPLETED" }, select: { hospitalId: true } });
    if (!visit) throw apiError(HttpStatus.FORBIDDEN, "VISIT_NOT_COMPLETED", "You can review a hospital after it marks your visit as completed.");
    try {
      const review = await this.prisma.review.create({
        data: { travelerId, appointmentId, hospitalId: visit.hospitalId, rating, comment: comment?.trim() || null },
      });
      return { id: review.id, status: "pending" };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw apiError(HttpStatus.CONFLICT, "ALREADY_REVIEWED", "You already reviewed this visit.");
      }
      throw error;
    }
  }

  async mine(travelerId: string) {
    const rows = await this.prisma.review.findMany({
      where: { travelerId, hospitalId: { not: null } },
      select: { id: true, appointmentId: true, rating: true, comment: true, status: true, createdAt: true, hospital: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return { items: rows.map((row) => ({ ...row, hospital: row.hospital?.name ?? null, status: row.status.toLowerCase(), createdAt: row.createdAt.toISOString() })) };
  }

  async remove(travelerId: string, id: string): Promise<void> {
    const { count } = await this.prisma.review.deleteMany({ where: { id, travelerId } });
    if (count !== 1) throw this.notFound();
  }

  /** No name or visit date: saying who visited a hospital is private. */
  async forHospital(hospitalId: string) {
    const where = { hospitalId, status: "PUBLISHED" as const, hospital: { verificationStatus: "VERIFIED" as const } };
    const [totals, rows] = await Promise.all([
      this.prisma.review.aggregate({ where, _avg: { rating: true }, _count: true }),
      this.prisma.review.findMany({ where, select: { id: true, rating: true, comment: true }, orderBy: { createdAt: "desc" }, take: 20 }),
    ]);
    return { items: rows, total: totals._count, average: totals._avg.rating === null ? null : Math.round(totals._avg.rating * 10) / 10 };
  }

  async waiting() {
    const rows = await this.prisma.review.findMany({
      where: { status: "PENDING", hospitalId: { not: null } },
      select: { id: true, rating: true, comment: true, createdAt: true, hospital: { select: { name: true, city: true } } },
      orderBy: { createdAt: "asc" },
      take: 100,
    });
    return { items: rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })) };
  }

  async decide(actorId: string, id: string, input: unknown) {
    const status = input && typeof input === "object" ? (input as Record<string, unknown>).status : undefined;
    if (status !== "PUBLISHED" && status !== "REJECTED") throw apiError(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Choose publish or reject.");
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.review.updateMany({ where: { id, status: "PENDING" }, data: { status } });
      if (count !== 1) throw apiError(HttpStatus.CONFLICT, "NOT_WAITING_FOR_REVIEW", "This review was already checked or deleted.");
      await tx.accessAuditLog.create({ data: { actorId, resourceType: "review", resourceId: id, action: "CHECK_REVIEW", metadata: { status } } });
    });
    return { id, status: status.toLowerCase() };
  }

  private notFound() {
    return apiError(HttpStatus.NOT_FOUND, "REVIEW_NOT_FOUND", "Review not found.");
  }
}
