import { describe, expect, it } from "vitest";
import { emergencyContactAction, emergencyNumberStatus, locationPermissionStatus } from "./sos-emergency.logic";

describe("SOS emergency safeguards", () => {
  it("creates a call action only for a valid supplied contact number", () => {
    expect(emergencyContactAction({ name: "Sam", phone: "+1 (555) 123-4567" })).toEqual({ label: "Call Sam", url: "tel:+15551234567" });
    expect(emergencyContactAction({ name: "Sam", phone: "" })).toBeNull();
    expect(emergencyContactAction({ name: null, phone: "112" })).toBeNull();
  });

  it("does not claim location sharing or provide an unverified local number", () => {
    expect(locationPermissionStatus).toBe("Not requested");
    expect(emergencyNumberStatus).toMatch(/verified number source is not configured/);
  });
});
