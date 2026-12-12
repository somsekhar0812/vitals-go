import { describe, expect, it } from "vitest";
import type { PublicAppConfig } from "@vitalsgo/contracts";
import { noShareSummary, sharingUnavailableMessage } from "./share-medical-information.logic";

const config = (documents: boolean): PublicAppConfig => ({ serviceMode: "demo", apiVersion: 1, features: { authentication: true, providerDiscovery: true, appointmentBooking: true, accommodationBooking: true, medicalDocumentStorage: documents } });

describe("medical information sharing availability", () => {
  it("requires document storage and backend grant safeguards", () => {
    expect(sharingUnavailableMessage(config(false))).toMatch(/storage is disabled/);
    expect(sharingUnavailableMessage(config(true))).toMatch(/consent grants/);
  });

  it("does not imply that any information was shared", () => {
    expect(noShareSummary).toContain("nothing has been shared");
  });
});
