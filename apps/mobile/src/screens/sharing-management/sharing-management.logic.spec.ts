import { describe, expect, it } from "vitest";
import type { PublicAppConfig } from "@vitalsgo/contracts";
import { sharingManagementUnavailable, unavailableGrantMessage, unavailableHistoryMessage } from "./sharing-management.logic";

const config = (enabled: boolean): PublicAppConfig => ({ serviceMode: "demo", apiVersion: 1, features: { authentication: true, providerDiscovery: true, appointmentBooking: true, accommodationBooking: true, medicalDocumentStorage: enabled } });

describe("sharing management unavailable state", () => {
  it("reports the storage gate and missing management endpoints", () => {
    expect(sharingManagementUnavailable(config(false))).toMatch(/storage is disabled/);
    expect(sharingManagementUnavailable(config(true))).toMatch(/revocation endpoints/);
  });

  it("does not represent unavailable grant or event data as empty", () => {
    expect(unavailableGrantMessage).toContain("does not mean there are no grants");
    expect(unavailableHistoryMessage).toContain("no events are shown");
  });
});
