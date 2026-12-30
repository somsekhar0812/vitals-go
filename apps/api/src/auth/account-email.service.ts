import { BadRequestException, HttpStatus, Injectable, Logger, UnauthorizedException } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import type { EmailTokenPurpose } from "@prisma/client";
import { apiError } from "../appointments/api-error.js";
import { EMAIL_LINKS, LOGIN_PER_EMAIL, RateLimiter } from "../common/rate-limiter.service.js";
import { PrismaService } from "../database/prisma.service.js";
import { MailService } from "../notifications/mail.service.js";
import { hashPassword, verifyPassword } from "./password.js";

const VERIFY_LIFETIME_MS = 24 * 60 * 60 * 1000;
const RESET_LIFETIME_MS = 30 * 60 * 1000;

/** Email verification, password reset and password change. */
@Injectable()
export class AccountEmailService {
  private readonly logger = new Logger("AccountEmail");
  private readonly appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly limits: RateLimiter,
  ) {}

  /** Sent on sign-up. Registration must succeed even when email does not. */
  async sendVerificationQuietly(userId: string): Promise<void> {
    if (!this.mail.configured) return;
    try {
      await this.sendVerification(userId);
    } catch {
      this.logger.error("Verification email could not be prepared.");
    }
  }

  async requestVerification(userId: string) {
    this.requireMail();
    await this.limits.hit(EMAIL_LINKS, `verify:${userId}`);
    return { status: await this.sendVerification(userId) };
  }

  async verify(input: unknown) {
    const token = this.text(input, "token");
    const userId = await this.prisma.$transaction(async (tx) => {
      const id = await this.consume(tx, token, "VERIFY_EMAIL");
      await tx.user.updateMany({ where: { id, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } });
      return id;
    });
    return { verified: Boolean(userId) };
  }

  /** Always gives the same answer, so it cannot be used to find out who has an account. */
  async forgotPassword(input: unknown) {
    this.requireMail();
    const email = this.text(input, "email").trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw this.invalid("email");
    await this.limits.hit(EMAIL_LINKS, `reset:${email}`);
    void this.sendReset(email);
    return { message: "If an account exists for that email, a reset link is on its way." };
  }

  async resetPassword(input: unknown) {
    const token = this.text(input, "token");
    const passwordHash = hashPassword(this.password(input, "password"));
    const now = new Date();
    const user = await this.prisma.$transaction(async (tx) => {
      const id = await this.consume(tx, token, "RESET_PASSWORD");
      await tx.userSession.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: now } });
      await tx.emailToken.updateMany({ where: { userId: id, purpose: "RESET_PASSWORD", usedAt: null }, data: { usedAt: now } });
      await tx.accessAuditLog.create({
        data: { actorId: id, resourceType: "user", resourceId: id, action: "RESET_PASSWORD" },
      });
      // Opening the link also proves the address belongs to this person.
      return tx.user.update({ where: { id }, data: { passwordHash, emailVerifiedAt: now }, select: { email: true } });
    });
    if (user.email) {
      await this.limits.clear(LOGIN_PER_EMAIL, user.email);
      this.sendPasswordChanged(user.email);
    }
    return { success: true };
  }

  async changePassword(userId: string, sessionId: string, input: unknown) {
    const current = this.password(input, "currentPassword");
    const next = this.password(input, "newPassword");
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true, passwordHash: true },
    });
    const subject = user.email ?? userId;
    await this.limits.hit(LOGIN_PER_EMAIL, subject);
    if (!user.passwordHash || !verifyPassword(current, user.passwordHash)) {
      throw apiError(HttpStatus.BAD_REQUEST, "CURRENT_PASSWORD_INCORRECT", "Your current password is incorrect.");
    }
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { passwordHash: hashPassword(next) } }),
      this.prisma.userSession.updateMany({
        where: { userId, id: { not: sessionId }, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.accessAuditLog.create({
        data: { actorId: userId, resourceType: "user", resourceId: userId, action: "CHANGE_PASSWORD" },
      }),
    ]);
    await this.limits.clear(LOGIN_PER_EMAIL, subject);
    if (user.email) this.sendPasswordChanged(user.email);
    return { success: true };
  }

  private async sendVerification(userId: string): Promise<"sent" | "already_verified" | "not_sent"> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, emailVerifiedAt: true },
    });
    if (!user?.email) throw new UnauthorizedException();
    if (user.emailVerifiedAt) return "already_verified";
    const token = await this.createToken(userId, "VERIFY_EMAIL", VERIFY_LIFETIME_MS);
    const result = await this.mail.send(
      user.email,
      "Confirm your email for VitalsGo",
      `Open this link to confirm your email address:\n\n${this.appUrl}/#verify-email=${token}\n\nThe link works for 24 hours. If you did not create a VitalsGo account, ignore this email.`,
    );
    return result === "SENT" ? "sent" : "not_sent";
  }

  private async sendReset(email: string): Promise<void> {
    try {
      const user = await this.prisma.user.findUnique({ where: { email }, select: { id: true, status: true } });
      if (!user || user.status !== "ACTIVE") return;
      const token = await this.createToken(user.id, "RESET_PASSWORD", RESET_LIFETIME_MS);
      await this.mail.send(
        email,
        "Reset your VitalsGo password",
        `Open this link to choose a new password:\n\n${this.appUrl}/#reset-password=${token}\n\nThe link works once, for 30 minutes. If you did not ask for this, ignore this email. Your password has not changed.`,
      );
    } catch {
      this.logger.error("Password reset email could not be prepared.");
    }
  }

  private sendPasswordChanged(email: string): void {
    void this.mail.send(
      email,
      "Your VitalsGo password was changed",
      "Your VitalsGo password was just changed, and other devices were signed out.\n\nIf this was not you, use \"Forgot password\" on the sign-in page now and contact VitalsGo support.",
    );
  }

  /** The token sits after # in the link, so browsers never send it to a server or in a Referer. */
  private async createToken(userId: string, purpose: EmailTokenPurpose, lifetimeMs: number): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    await this.prisma.emailToken.create({
      data: { userId, purpose, tokenHash: this.hash(token), expiresAt: new Date(Date.now() + lifetimeMs) },
    });
    return token;
  }

  /** Marks the token used in one step, so a link cannot be used twice at the same moment. */
  private async consume(
    tx: Pick<PrismaService, "emailToken">,
    token: string,
    purpose: EmailTokenPurpose,
  ): Promise<string> {
    const tokenHash = this.hash(token);
    const now = new Date();
    const used = await tx.emailToken.updateMany({
      where: { tokenHash, purpose, usedAt: null, expiresAt: { gt: now }, user: { status: "ACTIVE" } },
      data: { usedAt: now },
    });
    if (used.count !== 1) {
      throw apiError(HttpStatus.BAD_REQUEST, "LINK_INVALID", "This link has expired or was already used. Ask for a new one.");
    }
    const { userId } = await tx.emailToken.findUniqueOrThrow({ where: { tokenHash }, select: { userId: true } });
    return userId;
  }

  private hash(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private requireMail(): void {
    if (!this.mail.configured) {
      throw apiError(HttpStatus.SERVICE_UNAVAILABLE, "EMAIL_NOT_CONFIGURED", "Email is not set up on this server yet.");
    }
  }

  private text(input: unknown, field: string): string {
    const value = input && typeof input === "object" ? (input as Record<string, unknown>)[field] : undefined;
    if (typeof value !== "string" || value.length === 0 || value.length > 512) throw this.invalid(field);
    return value;
  }

  private password(input: unknown, field: string): string {
    const value = this.text(input, field);
    if (value.length < 12 || value.length > 128) throw this.invalid(field);
    return value;
  }

  private invalid(field: string): BadRequestException {
    return new BadRequestException({ code: "VALIDATION_ERROR", message: `The ${field} field is invalid.` });
  }
}
