import { describe, expect, it } from "vitest";
import { connectionExplanation, connectionStatus, continueRoute } from "./content";

describe("government health connection placeholder", () => {
  it("clearly describes the integration as unavailable and planned", () => {
    expect(connectionStatus).toMatch(/planned/i);
    expect(connectionStatus).toMatch(/unavailable/i);
    expect(connectionExplanation).toMatch(/ABDM\/ABHA/);
  });

  it("continues to an existing route without connecting", () => {
    expect(continueRoute).toBe("/travel-profile");
  });
});
