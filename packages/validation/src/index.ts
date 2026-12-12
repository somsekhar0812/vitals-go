import { z } from "zod";
import type { ProfilePatch } from "@vitalsgo/contracts";

export const pageQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const profilePatchSchema: z.ZodType<ProfilePatch> = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    dateOfBirth: z.string().date().nullable().optional(),
    language: z.string().trim().min(2).max(16).optional(),
    emergencyContactName: z.string().trim().max(120).nullable().optional(),
    emergencyContactPhone: z.string().trim().max(32).nullable().optional(),
    accessibilityPreferences: z.record(z.unknown()).nullable().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one permitted profile field is required",
  });

export const opaqueIdSchema = z.string().min(1).max(200);
