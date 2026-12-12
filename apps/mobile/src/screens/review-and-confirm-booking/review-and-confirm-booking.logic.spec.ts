import { describe, expect, it } from "vitest";
import { bookingStatusLabel, unavailableChargeLabel } from "./review-and-confirm-booking.logic";

describe("booking review disclosures", () => {
  it("keeps pending demo requests distinct from confirmed bookings", () => {
    expect(bookingStatusLabel("requested", "not_confirmed", "synthetic-demo")).toContain("provider not confirmed");
    expect(bookingStatusLabel("confirmed", "confirmed", "verified-api")).toBe("Confirmed by the booking service");
    expect(bookingStatusLabel("requested", "not_confirmed", "verified-api")).toContain("confirmation pending");
  });

  it("does not render an unknown fee as zero", () => {
    expect(unavailableChargeLabel(null)).toBe("Fee not supplied by the provider/API.");
    expect(unavailableChargeLabel(0)).toBe("Fee supplied by source: ₹0.");
  });
});
