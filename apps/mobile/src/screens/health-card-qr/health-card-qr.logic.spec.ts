import { describe, expect, it } from "vitest";
import { healthCardPurpose, qrPlaceholderLabel, summarizeHealthCardProfile } from "./health-card-qr.logic";

describe("health card prototype", () => {
  it("keeps the profile summary minimal", () => {
    expect(summarizeHealthCardProfile({ profile: { fullName: "  A Traveler ", language: " en " } })).toEqual({ fullName: "A Traveler", language: "en" });
    expect(summarizeHealthCardProfile({ profile: null })).toEqual({ fullName: null, language: null });
  });

  it("labels the visual placeholder as nonfunctional", () => {
    expect(qrPlaceholderLabel).toContain("NOT SCANNABLE");
    expect(healthCardPurpose).toContain("does not grant access");
  });
});
