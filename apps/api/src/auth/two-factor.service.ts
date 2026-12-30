import { HttpStatus, Injectable } from "@nestjs/common";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { apiError } from "../appointments/api-error.js";
import { drawQr } from "../common/qr.js";
import { LOGIN_PER_EMAIL, RateLimiter, TWO_FACTOR_CODES } from "../common/rate-limiter.service.js";
import { PrismaService } from "../database/prisma.service.js";
import { MailService } from "../notifications/mail.service.js";
import { verifyPassword } from "./password.js";
import { base32, matchingStep, newSecret } from "./totp.js";

const RECOVERY_CODES = 8;
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

/** Two-step sign-in: a code from an authenticator app after the password. */
@Injectable()
export class TwoFactorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly limits: RateLimiter,
    private readonly mail: MailService,
  ) {}

  async status(userId: string) {
    const row = await this.prisma.twoFactor.findUnique({ where: { userId } });
    return { available: this.key() !== null, enabled: Boolean(row?.enabledAt), recoveryCodesLeft: row?.enabledAt ? row.recoveryCodeHashes.length : 0 };
  }

  /** Step one: shows the secret. Nothing changes at sign-in until a correct code is entered. */
  async setup(userId: string, input: unknown) {
    this.requireKey();
    const { email } = await this.confirmPassword(userId, input);
    if (await this.prisma.twoFactor.count({ where: { userId, enabledAt: { not: null } } })) {
      throw apiError(HttpStatus.CONFLICT, "TWO_FACTOR_ON", "Two-step sign-in is already on.");
    }
    const secret = newSecret();
    const data = { secret: this.encrypt(secret), enabledAt: null, lastStep: 0, recoveryCodeHashes: [] };
    await this.prisma.twoFactor.upsert({ where: { userId }, create: { userId, ...data }, update: data });
    const text = base32(secret);
    const label = encodeURIComponent(`VitalsGo:${email ?? "account"}`);
    return { secret: text, qr: drawQr(`otpauth://totp/${label}?secret=${text}&issuer=VitalsGo`) };
  }

  /** Step two: proves the app works, then turns it on and signs out other devices. */
  async enable(userId: string, sessionId: string, input: unknown) {
    this.requireKey();
    await this.limits.hit(TWO_FACTOR_CODES, userId);
    const row = await this.prisma.twoFactor.findUnique({ where: { userId } });
    if (!row || row.enabledAt) throw apiError(HttpStatus.CONFLICT, "TWO_FACTOR_NOT_STARTED", "Start again from Security.");
    const step = matchingStep(this.decrypt(row.secret), this.code(input));
    if (step === null) throw this.wrongCode(HttpStatus.BAD_REQUEST);
    const codes = Array.from({ length: RECOVERY_CODES }, () => base32(randomBytes(10)).slice(0, 10));
    await this.prisma.$transaction([
      this.prisma.twoFactor.update({ where: { userId }, data: { enabledAt: new Date(), lastStep: step, recoveryCodeHashes: codes.map(hash) } }),
      this.prisma.userSession.updateMany({ where: { userId, id: { not: sessionId }, revokedAt: null }, data: { revokedAt: new Date() } }),
      this.prisma.accessAuditLog.create({ data: { actorId: userId, resourceType: "user", resourceId: userId, action: "TURN_ON_TWO_FACTOR" } }),
    ]);
    await this.limits.clear(TWO_FACTOR_CODES, userId);
    await this.tell(userId, "on");
    return { recoveryCodes: codes.map((code) => `${code.slice(0, 5)}-${code.slice(5)}`) };
  }

  async disable(userId: string, input: unknown) {
    await this.confirmPassword(userId, input);
    await this.check(userId, this.code(input));
    await this.prisma.$transaction([
      this.prisma.twoFactor.deleteMany({ where: { userId } }),
      this.prisma.accessAuditLog.create({ data: { actorId: userId, resourceType: "user", resourceId: userId, action: "TURN_OFF_TWO_FACTOR" } }),
    ]);
    await this.tell(userId, "off");
    return { enabled: false };
  }

  /** Called after the password was correct. Passes when two-step sign-in is off. */
  async check(userId: string, code: unknown): Promise<void> {
    const row = await this.prisma.twoFactor.findUnique({ where: { userId } });
    if (!row?.enabledAt) return;
    if (code === undefined || code === null || code === "") {
      throw apiError(HttpStatus.UNAUTHORIZED, "TWO_FACTOR_REQUIRED", "Enter the 6-digit code from your authenticator app.");
    }
    if (typeof code !== "string" || code.length > 32) throw this.wrongCode();
    const entered = code.replace(/[\s-]/g, "").toUpperCase();
    await this.limits.hit(TWO_FACTOR_CODES, userId);
    if (/^\d{6}$/.test(entered)) {
      const step = matchingStep(this.decrypt(row.secret), entered);
      // Saved in one step, so the same code cannot sign in twice.
      const used = step === null ? 0 : (await this.prisma.twoFactor.updateMany({ where: { userId, lastStep: { lt: step } }, data: { lastStep: step } })).count;
      if (used !== 1) throw this.wrongCode();
    } else {
      const used = await this.prisma.$executeRaw`
        UPDATE "two_factor" SET "recoveryCodeHashes" = array_remove("recoveryCodeHashes", ${hash(entered)})
        WHERE "userId" = ${userId}::uuid AND ${hash(entered)} = ANY("recoveryCodeHashes")`;
      if (used !== 1) throw this.wrongCode();
    }
    await this.limits.clear(TWO_FACTOR_CODES, userId);
  }

  private async confirmPassword(userId: string, input: unknown) {
    const password = input && typeof input === "object" ? (input as Record<string, unknown>).password : undefined;
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true, passwordHash: true } });
    const subject = user.email ?? userId;
    await this.limits.hit(LOGIN_PER_EMAIL, subject);
    if (typeof password !== "string" || password.length > 128 || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      throw apiError(HttpStatus.BAD_REQUEST, "CURRENT_PASSWORD_INCORRECT", "Your password is incorrect.");
    }
    await this.limits.clear(LOGIN_PER_EMAIL, subject);
    return user;
  }

  private async tell(userId: string, state: "on" | "off") {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (!user?.email) return;
    void this.mail.send(user.email, `Two-step sign-in is ${state}`, `Two-step sign-in was just turned ${state} for your VitalsGo account.\n\nIf this was not you, use "Forgot password" on the sign-in page now and contact VitalsGo support.`);
  }

  private code(input: unknown): string {
    const code = input && typeof input === "object" ? (input as Record<string, unknown>).code : undefined;
    if (typeof code !== "string" || !code.trim()) throw this.wrongCode(HttpStatus.BAD_REQUEST);
    return code.replace(/\s/g, "");
  }

  private wrongCode(status = HttpStatus.UNAUTHORIZED) {
    return apiError(status, "TWO_FACTOR_INCORRECT", "That code is not correct, or was already used. Wait for the next one and try again.");
  }

  private key(): Buffer | null {
    const value = process.env.TWO_FACTOR_KEY ?? "";
    return value.length >= 32 ? createHash("sha256").update(value).digest() : null;
  }

  private requireKey(): Buffer {
    const key = this.key();
    if (!key) throw apiError(HttpStatus.SERVICE_UNAVAILABLE, "TWO_FACTOR_NOT_CONFIGURED", "Two-step sign-in is not set up on this server yet.");
    return key;
  }

  private encrypt(secret: Buffer): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.requireKey(), iv);
    const body = Buffer.concat([cipher.update(secret), cipher.final()]);
    return [iv, cipher.getAuthTag(), body].map((part) => part.toString("base64")).join(".");
  }

  private decrypt(saved: string): Buffer {
    const [iv, tag, body] = saved.split(".").map((part) => Buffer.from(part, "base64"));
    const decipher = createDecipheriv("aes-256-gcm", this.requireKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]);
  }
}
