import { describe, expect, it } from "vitest";
import type { PublicAppConfig } from "@vitalsgo/contracts";
import { deletionDisclosure, documentMutationUnavailable } from "./edit-delete-document.logic";

const config = (enabled: boolean): PublicAppConfig => ({ serviceMode: "demo", apiVersion: 1, features: { authentication: true, providerDiscovery: true, appointmentBooking: true, accommodationBooking: true, medicalDocumentStorage: enabled } });

describe("document mutation availability", () => {
  it("explains disabled storage without implying records are available", () => {
    expect(documentMutationUnavailable(config(false))).toMatch(/storage is disabled/);
  });

  it("does not claim mutation or secure deletion support", () => {
    expect(documentMutationUnavailable(config(true))).toMatch(/does not expose verified/);
    expect(deletionDisclosure).toMatch(/No deletion request has been submitted/);
  });
});
