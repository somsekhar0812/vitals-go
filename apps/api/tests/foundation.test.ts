import { describe, expect, it, vi } from "vitest";
import type { ExecutionContext } from "@nestjs/common";
import type { Reflector } from "@nestjs/core";
import { AuthGuard } from "../src/auth/auth.guard.js";
import { AppConfigService } from "../src/config/app-config.service.js";
import type { StorageService } from "../src/medical-records/storage.service.js";
import type { PrismaService } from "../src/database/prisma.service.js";

describe("API foundation boundaries", () => {
  it("rejects private routes without a valid database session", async () => {
    const reflector = {
      getAllAndOverride: () => false,
    } as unknown as Reflector;
    const guard = new AuthGuard(reflector, {} as PrismaService);
    const context = {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => ({}) }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toThrow();
  });

  it("accepts a private request only when the bearer maps to an active session", async () => {
    const reflector = {
      getAllAndOverride: () => false,
    } as unknown as Reflector;
    const prisma = {
      userSession: { updateMany: async () => ({ count: 1 }),
        findUnique: vi.fn().mockResolvedValue({
          id: "session-id",
          userId: "verified-id",
          expiresAt: new Date(Date.now() + 60_000),
          revokedAt: null,
          user: {
            status: "ACTIVE",
            platformRole: "TRAVELER",
            providerMemberships: [],
          },
        }),
      },
    } as unknown as PrismaService;
    const guard = new AuthGuard(reflector, prisma);
    const request = {
      headers: { authorization: `Bearer ${"a".repeat(43)}` },
    };
    const context = {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    expect(await guard.canActivate(context)).toBe(true);
    expect(request).toHaveProperty("user.id", "verified-id");
  });

  it("exposes only public, explicit foundation capabilities", () => {
    const config = new AppConfigService({ configured: false } as StorageService).getPublicConfig();

    expect(config).toEqual({
      serviceMode: "demo",
      apiVersion: 1,
      features: {
        authentication: true,
        providerDiscovery: true,
        appointmentBooking: true,
        accommodationBooking: true,
        medicalDocumentStorage: false,
      },
    });
  });
});
