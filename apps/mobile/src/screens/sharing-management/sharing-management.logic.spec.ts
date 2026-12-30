import { describe, expect, it } from "vitest";
import { accessText, sharingStatusText } from "./sharing-management.logic";

const grant = { purpose: "Second opinion", status: "active", expiresAt: "2027-01-06T06:00:00.000Z", revokedAt: null };

describe("sharing status", () => {
  it("never describes ended or stopped sharing as active", () => {
    expect(sharingStatusText(grant)).toMatch(/shared until/);
    expect(sharingStatusText({ ...grant, status: "expired" })).toMatch(/ended/);
    expect(sharingStatusText({ ...grant, status: "revoked", revokedAt: "2027-01-02T06:00:00.000Z" })).toMatch(/stopped/);
  });

  it("separates viewing the list from downloading a file", () => {
    expect(accessText({ action: "listed", documentTitle: null, at: grant.expiresAt })).toMatch(/Viewed the list/);
    expect(accessText({ action: "downloaded", documentTitle: "Blood test", at: grant.expiresAt })).toMatch(/Downloaded Blood test/);
  });
});
