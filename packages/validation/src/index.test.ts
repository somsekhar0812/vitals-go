import { describe, expect, it } from "vitest";
import { pageQuerySchema, profilePatchSchema } from "./index.js";

describe("pageQuerySchema", () => {
  it("applies safe defaults and caps page size", () => {
    expect(pageQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
    expect(pageQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
  });
});

describe("profilePatchSchema", () => {
  it("accepts only permitted non-empty profile changes", () => {
    expect(profilePatchSchema.parse({ fullName: "A Traveler" })).toEqual({
      fullName: "A Traveler",
    });
    expect(profilePatchSchema.safeParse({ email: "new@example.test" }).success).toBe(false);
    expect(profilePatchSchema.safeParse({}).success).toBe(false);
  });
});
