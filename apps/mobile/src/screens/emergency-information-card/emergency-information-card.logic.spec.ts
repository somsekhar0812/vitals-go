import { describe, expect, it } from "vitest";
import type { Profile } from "@vitalsgo/contracts";
import { buildEmergencyCardPreview, hasCardContent, privacyDisclosure } from "./emergency-information-card.logic";

const profile: Profile = { id: "synthetic", email: null, phone: null, status: "active", profile: { fullName: " Taylor Traveler ", dateOfBirth: null, language: "en", emergencyContactName: " Casey Contact ", emergencyContactPhone: "+15551234567", accessibilityPreferences: null } };

describe("emergency information card preview", () => {
  it("includes only explicitly selected limited fields", () => {
    expect(buildEmergencyCardPreview(profile, { name: false, emergencyContact: true })).toEqual({ name: null, contactName: "Casey Contact", contactPhone: "+15551234567" });
    expect(hasCardContent(buildEmergencyCardPreview(profile, { name: false, emergencyContact: false }))).toBe(false);
  });

  it("discloses preview-only privacy behavior", () => {
    expect(privacyDisclosure).toMatch(/not saved as a card or shared/);
  });
});
