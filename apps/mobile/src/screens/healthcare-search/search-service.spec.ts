import { describe, expect, it } from "vitest";
import { sanitizeSearchQuery } from "./search-query";

describe("sanitizeSearchQuery", () => {
  it("trims whitespace and removes control characters", () => {
    expect(sanitizeSearchQuery("  cardio\nlogy\u0000 ")).toBe("cardiology");
  });

  it("limits query length", () => {
    expect(sanitizeSearchQuery("x".repeat(120))).toHaveLength(100);
  });
});
