import { describe, expect, it } from "vitest";
import type { Profile } from "@vitalsgo/contracts";
import { profileDraft, validateProfileDraft, type TravelerProfileDraft } from "./traveler-profile.logic";

const base: TravelerProfileDraft = { fullName: "Taylor Traveler", language: "en", emergencyContactName: "", emergencyContactPhone: "", accessibility: { largeText: false, highContrast: false, screenReaderSupport: false } };
const profile: Profile = { id: "test", email: "t@example.test", phone: null, status: "active", profile: { fullName: "Taylor Traveler", dateOfBirth: null, language: "hi", emergencyContactName: "Casey", emergencyContactPhone: "+15551234567", accessibilityPreferences: { largeText: true } } };

describe("traveler profile editing", () => {
  it("maps supported profile and accessibility values", () => {
    expect(profileDraft(profile)).toEqual({ ...base, language: "hi", emergencyContactName: "Casey", emergencyContactPhone: "+15551234567", accessibility: { largeText: true, highContrast: false, screenReaderSupport: false } });
  });

  it("validates required name and optional contact phone", () => {
    expect(validateProfileDraft({ ...base, fullName: "x" })).toMatch(/name between/);
    expect(validateProfileDraft({ ...base, emergencyContactPhone: "call me" })).toMatch(/valid emergency contact/);
    expect(validateProfileDraft(base)).toBeNull();
  });
});
