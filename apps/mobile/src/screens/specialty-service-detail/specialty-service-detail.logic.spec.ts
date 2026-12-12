import { describe, expect, it } from "vitest";
import { bookingRequirements, suppliedFeeLabel } from "./specialty-service-detail.logic";

describe("specialty and service detail disclosures", () => {
  it("never treats a missing or unconfirmed fee as zero", () => {
    expect(suppliedFeeLabel(null, false)).toBe("Fee not supplied.");
    expect(suppliedFeeLabel("", true)).toBe("Fee not supplied.");
    expect(suppliedFeeLabel("0", true)).toBe("₹0");
  });

  it("states the provider and scheduling requirements", () => {
    expect(bookingRequirements().join(" ")).toContain("recheck a slot");
  });
});
