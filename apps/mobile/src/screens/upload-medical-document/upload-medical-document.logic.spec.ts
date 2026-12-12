import { describe, expect, it } from "vitest";
import type { PublicAppConfig } from "@vitalsgo/contracts";
import { uploadRulesLabel, uploadUnavailableReason } from "./upload-medical-document.logic";

const config = (enabled: boolean): PublicAppConfig => ({ serviceMode: "demo", apiVersion: 1, features: { authentication: true, providerDiscovery: true, appointmentBooking: true, accommodationBooking: true, medicalDocumentStorage: enabled } });

describe("upload availability copy", () => {
  it("does not invent file rules while secure storage is disabled", () => {
    expect(uploadUnavailableReason(config(false))).toMatch(/disabled/);
    expect(uploadRulesLabel(config(false))).toMatch(/not published/);
  });

  it("still requires upload limits and authorization when enabled", () => {
    expect(uploadUnavailableReason(config(true))).toMatch(/authorization flow/);
    expect(uploadRulesLabel(config(true))).toMatch(/not supplied/);
  });
});
