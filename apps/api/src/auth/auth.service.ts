import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { Prisma } from "@prisma/client";
import { StaffRole } from "@prisma/client";
import { PrismaService } from "../database/prisma.service.js";
import { LoginAttemptLimiter } from "./login-attempt-limiter.js";

const SESSION_LIFETIME_MS = 1000 * 60 * 60 * 24 * 14;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly loginAttempts: LoginAttemptLimiter,
  ) {}

  async register(input: unknown) {
    const body = this.object(input);
    this.rejectKeys(body, [
      "email",
      "phone",
      "password",
      "fullName",
      "language",
    ]);
    const email = this.email(body.email);
    const phone = this.optionalPhone(body.phone);
    const password = this.password(body.password);
    const fullName = this.fullName(body.fullName);
    const language = this.optionalLanguage(body.language);
    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          phone,
          passwordHash: this.hashPassword(password),
          profile: {
            create: { fullName, language },
          },
        },
        select: { id: true },
      });
      return this.createSession(user.id);
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException({
          code: "ACCOUNT_ALREADY_EXISTS",
          message: "An account already exists for that email or phone number.",
        });
      }
      throw error;
    }
  }

  async login(input: unknown) {
    const body = this.object(input);
    this.rejectKeys(body, ["email", "password"]);
    const email = this.email(body.email);
    const password = this.password(body.password);
    this.loginAttempts.begin(email);
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        passwordHash: true,
        status: true,
        platformRole: true,
        providerMemberships: {
          select: {
            role: true,
            hospitalId: true,
            accommodationId: true,
          },
        },
      },
    });
    if (
      !user ||
      user.status !== "ACTIVE" ||
      !user.passwordHash ||
      !this.verifyPassword(password, user.passwordHash)
    ) {
      throw new UnauthorizedException({
        code: "INVALID_CREDENTIALS",
        message: "Email or password is incorrect.",
      });
    }

    this.loginAttempts.succeeded(email);
    const session = await this.createSession(user.id);
    return {
      ...session,
      access: {
        platformRole: user.platformRole,
        memberships: user.providerMemberships,
      },
    };
  }

  async createStaffAccount(createdBy: string, input: unknown) {
    const body = this.object(input);
    this.rejectKeys(body, [
      "email",
      "password",
      "role",
      "hospitalId",
      "accommodationId",
    ]);
    const email = this.email(body.email);
    const password = this.password(body.password);
    const role = body.role;
    if (
      role !== StaffRole.ADMIN &&
      role !== StaffRole.MANAGER &&
      role !== StaffRole.CLINICIAN &&
      role !== StaffRole.STAFF
    ) {
      throw this.invalid("role");
    }
    const hospitalId = body.hospitalId;
    const accommodationId = body.accommodationId;
    const hospitalScope =
      hospitalId === undefined ? null : this.uuid(hospitalId, "hospitalId");
    const accommodationScope =
      accommodationId === undefined
        ? null
        : this.uuid(accommodationId, "accommodationId");
    if ((hospitalScope === null) === (accommodationScope === null)) {
      throw this.invalid("organization");
    }
    if (accommodationScope && role === StaffRole.CLINICIAN) {
      throw this.invalid("role");
    }
    const created = await this.prisma.$transaction(async (tx) => {
      if (hospitalScope) {
        const organization = await tx.hospital.findUnique({
          where: { id: hospitalScope },
          select: { id: true },
        });
        if (!organization) throw this.invalid("hospitalId");
      }
      if (accommodationScope) {
        const organization = await tx.accommodation.findUnique({
          where: { id: accommodationScope },
          select: { id: true },
        });
        if (!organization) throw this.invalid("accommodationId");
      }
      const user = await tx.user.create({
        data: {
          email,
          passwordHash: this.hashPassword(password),
          providerMemberships: {
            create: {
              role,
              hospitalId: hospitalScope,
              accommodationId: accommodationScope,
            },
          },
        },
        select: { id: true, email: true },
      });
      await tx.accessAuditLog.create({
        data: {
          actorId: createdBy,
          resourceType: "provider_membership",
          resourceId: user.id,
          action: "CREATE_STAFF_ACCOUNT",
          metadata: {
            role,
            hospitalId: hospitalScope,
            accommodationId: accommodationScope,
          },
        },
      });
      return user;
    });
    return { ...created, role };
  }

  async logout(userId: string, sessionId: string): Promise<{ success: true }> {
    await this.prisma.userSession.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  async getProfile(userId: string) {
    const profile = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phone: true,
        status: true,
        profile: {
          select: {
            fullName: true,
            dateOfBirth: true,
            language: true,
            emergencyContactName: true,
            emergencyContactPhone: true,
            accessibilityPreferences: true,
          },
        },
      },
    });
    if (!profile) {
      throw new UnauthorizedException();
    }
    return profile;
  }

  async updateProfile(userId: string, input: unknown) {
    const body = this.object(input);
    this.rejectKeys(body, [
      "fullName",
      "dateOfBirth",
      "language",
      "emergencyContactName",
      "emergencyContactPhone",
      "accessibilityPreferences",
    ]);
    const data: {
      fullName?: string;
      dateOfBirth?: Date | null;
      language?: string;
      emergencyContactName?: string | null;
      emergencyContactPhone?: string | null;
      accessibilityPreferences?:
        | Prisma.InputJsonValue
        | typeof Prisma.JsonNull;
    } = {};
    if ("fullName" in body) data.fullName = this.fullName(body.fullName);
    if ("dateOfBirth" in body) {
      if (body.dateOfBirth === null) data.dateOfBirth = null;
      else if (
        typeof body.dateOfBirth === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(body.dateOfBirth)
      ) {
        const date = new Date(`${body.dateOfBirth}T00:00:00.000Z`);
        if (
          Number.isNaN(date.valueOf()) ||
          date.toISOString().slice(0, 10) !== body.dateOfBirth ||
          date > new Date()
        ) {
          throw this.invalid("dateOfBirth");
        }
        data.dateOfBirth = date;
      } else throw this.invalid("dateOfBirth");
    }
    if ("language" in body) data.language = this.optionalLanguage(body.language);
    if ("emergencyContactName" in body) {
      data.emergencyContactName = this.nullableString(
        body.emergencyContactName,
        "emergencyContactName",
        120,
      );
    }
    if ("emergencyContactPhone" in body) {
      data.emergencyContactPhone = this.nullableString(
        body.emergencyContactPhone,
        "emergencyContactPhone",
        32,
      );
    }
    if ("accessibilityPreferences" in body) {
      const preference = body.accessibilityPreferences;
      if (
        preference !== null &&
        (typeof preference !== "object" || Array.isArray(preference))
      ) {
        throw this.invalid("accessibilityPreferences");
      }
      data.accessibilityPreferences =
        preference === null
          ? Prisma.JsonNull
          : (preference as Prisma.InputJsonValue);
    }
    await this.prisma.travelerProfile.upsert({
      where: { userId },
      create: { userId, fullName: data.fullName ?? "Traveler", ...data },
      update: data,
    });
    return this.getProfile(userId);
  }

  private async createSession(userId: string) {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);
    await this.prisma.userSession.create({
      data: {
        userId,
        tokenHash: createHash("sha256").update(token).digest("hex"),
        expiresAt,
      },
    });
    return {
      accessToken: token,
      tokenType: "Bearer",
      expiresAt: expiresAt.toISOString(),
      user: await this.getProfile(userId),
    };
  }

  private hashPassword(password: string): string {
    const salt = randomBytes(16);
    const hash = scryptSync(password, salt, 64);
    return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
  }

  private verifyPassword(password: string, encoded: string): boolean {
    const [scheme, saltHex, hashHex] = encoded.split("$");
    if (
      scheme !== "scrypt" ||
      !/^[a-f0-9]{32}$/i.test(saltHex ?? "") ||
      !/^[a-f0-9]{128}$/i.test(hashHex ?? "")
    ) {
      return false;
    }
    const expected = Buffer.from(hashHex, "hex");
    const actual = scryptSync(password, Buffer.from(saltHex, "hex"), 64);
    return timingSafeEqual(actual, expected);
  }

  private object(input: unknown): Record<string, unknown> {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw this.invalid("request");
    }
    return input as Record<string, unknown>;
  }

  private rejectKeys(body: Record<string, unknown>, allowed: string[]): void {
    if (Object.keys(body).some((key) => !allowed.includes(key))) {
      throw this.invalid("request");
    }
  }

  private email(value: unknown): string {
    if (
      typeof value !== "string" ||
      value.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
    ) {
      throw this.invalid("email");
    }
    return value.trim().toLowerCase();
  }

  private optionalPhone(value: unknown): string | null {
    if (value === undefined || value === null || value === "") return null;
    if (typeof value !== "string" || !/^\+?[1-9]\d{7,14}$/.test(value)) {
      throw this.invalid("phone");
    }
    return value;
  }

  private uuid(value: unknown, field: string): string {
    if (
      typeof value !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
      )
    ) {
      throw this.invalid(field);
    }
    return value;
  }

  private password(value: unknown): string {
    if (
      typeof value !== "string" ||
      value.length < 12 ||
      value.length > 128
    ) {
      throw this.invalid("password");
    }
    return value;
  }

  private fullName(value: unknown): string {
    if (
      typeof value !== "string" ||
      value.trim().length < 2 ||
      value.trim().length > 120
    ) {
      throw this.invalid("fullName");
    }
    return value.trim();
  }

  private optionalLanguage(value: unknown): string {
    if (value === undefined) return "en";
    if (typeof value !== "string" || !/^[a-z]{2}(?:-[A-Z]{2})?$/.test(value)) {
      throw this.invalid("language");
    }
    return value;
  }

  private nullableString(
    value: unknown,
    field: string,
    maxLength: number,
  ): string | null {
    if (value === null || value === "") return null;
    if (
      typeof value !== "string" ||
      value.trim().length === 0 ||
      value.length > maxLength
    ) {
      throw this.invalid(field);
    }
    return value.trim();
  }

  private invalid(field: string): BadRequestException {
    return new BadRequestException({
      code: "VALIDATION_ERROR",
      message: `The ${field} field is invalid.`,
    });
  }

}
