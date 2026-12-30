import { describe, expect, it, vi } from "vitest";
import { HospitalsService } from "./hospitals.service.js";
import type { PrismaService } from "../database/prisma.service.js";

describe("HospitalsService.getById", () => {
  it("returns supported public profile fields for verified facilities", async () => {
    const updatedAt = new Date("2026-10-29T10:00:00.000Z");
    const findFirst = vi.fn().mockResolvedValue({
      id: "hospital-id",
      name: "Sample Clinic",
      city: "Pune",
      address: "Main Road",
      phone: "+912012345678",
      email: "clinic@example.test",
      operatingHours: { monday: "09:00–17:00" },
      facilities: ["Parking"],
      verificationStatus: "VERIFIED",
      isSample: false,
      updatedAt,
      services: [{ specialty: { name: "Cardiology" } }]
    });
    const prisma = { hospital: { findFirst } } as unknown as PrismaService;
    const service = new HospitalsService(prisma);

    await expect(service.getById("hospital-id")).resolves.toMatchObject({
      phone: "+912012345678",
      email: "clinic@example.test",
      operatingHours: { monday: "09:00–17:00" },
      facilities: ["Parking"],
      verificationStatus: "VERIFIED",
      updatedAt,
      specialties: ["Cardiology"],
      isDemo: false
    });
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ verificationStatus: "VERIFIED" })
    }));
  });
});
