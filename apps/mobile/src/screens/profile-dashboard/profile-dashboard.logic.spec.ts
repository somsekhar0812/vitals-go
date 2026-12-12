import { describe, expect, it } from "vitest";
import { profileInitials } from "./profile-dashboard.logic";

describe("profile avatar initials", () => {
  it("uses the first and last available name initials", () => {
    expect(profileInitials("  Taylor   Traveler ")).toBe("TT");
    expect(profileInitials("Sam")).toBe("S");
  });

  it("uses a brand fallback when no name is available", () => {
    expect(profileInitials(null)).toBe("V");
  });
});
