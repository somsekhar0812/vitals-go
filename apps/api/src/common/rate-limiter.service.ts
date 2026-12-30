import { HttpStatus, Injectable } from "@nestjs/common";
import { createHash } from "node:crypto";
import { apiError } from "../appointments/api-error.js";
import { PrismaService } from "../database/prisma.service.js";

export interface RateLimitRule {
  scope: string;
  max: number;
  windowMs: number;
}

const MINUTE = 60_000;
export const LOGIN_PER_EMAIL: RateLimitRule = { scope: "login-email", max: 5, windowMs: 15 * MINUTE };
export const AUTH_PER_CLIENT: RateLimitRule = { scope: "auth-client", max: 50, windowMs: 15 * MINUTE };
export const EMAIL_LINKS: RateLimitRule = { scope: "email-link", max: 5, windowMs: 60 * MINUTE };
export const TWO_FACTOR_CODES: RateLimitRule = { scope: "two-factor", max: 5, windowMs: 15 * MINUTE };
export const SUPPORT_MESSAGES: RateLimitRule = { scope: "support", max: 20, windowMs: 60 * MINUTE };
export const DATA_COPIES: RateLimitRule = { scope: "data-copy", max: 5, windowMs: 60 * MINUTE };
export const UPLOADS_PER_USER: RateLimitRule = { scope: "upload", max: 30, windowMs: 60 * MINUTE };

/** Fixed-window limits in PostgreSQL, so they survive restarts and are shared by every API instance. */
@Injectable()
export class RateLimiter {
  constructor(private readonly prisma: PrismaService) {}

  /** Counts one attempt atomically and rejects it when the window is already full. */
  async hit(rule: RateLimitRule, subject: string): Promise<void> {
    const resetsAt = new Date(Date.now() + rule.windowMs);
    const [row] = await this.prisma.$queryRaw<Array<{ count: number; resetsAt: Date }>>`
      INSERT INTO "rate_limits" AS r ("key", "count", "resetsAt")
      VALUES (${this.key(rule, subject)}, 1, ${resetsAt})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN r."resetsAt" <= now() THEN 1 ELSE LEAST(r."count" + 1, 1000000) END,
        "resetsAt" = CASE WHEN r."resetsAt" <= now() THEN EXCLUDED."resetsAt" ELSE r."resetsAt" END
      RETURNING "count", "resetsAt"`;
    if (row.count > rule.max) {
      const minutes = Math.max(1, Math.ceil((row.resetsAt.getTime() - Date.now()) / MINUTE));
      throw apiError(
        HttpStatus.TOO_MANY_REQUESTS,
        rule.scope === LOGIN_PER_EMAIL.scope ? "TOO_MANY_LOGIN_ATTEMPTS" : "TOO_MANY_REQUESTS",
        `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      );
    }
  }

  async clear(rule: RateLimitRule, subject: string): Promise<void> {
    await this.prisma.rateLimit.deleteMany({
      where: { OR: [{ key: this.key(rule, subject) }, { resetsAt: { lt: new Date() } }] },
    });
  }

  private key(rule: RateLimitRule, subject: string): string {
    return `${rule.scope}:${createHash("sha256").update(subject).digest("hex")}`;
  }
}
