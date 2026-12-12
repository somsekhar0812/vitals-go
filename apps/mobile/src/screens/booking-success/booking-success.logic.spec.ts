import { describe, expect, it } from "vitest";
import { bookingStatusMessage, isConfirmedBooking } from "./booking-success.logic";

describe("booking success status gate", () => {
  it("only confirms an explicit non-demo confirmed response", () => {
    expect(isConfirmedBooking({ status: "confirmed", confirmationStatus: "confirmed", source: "verified-api" })).toBe(true);
    expect(isConfirmedBooking({ status: "requested", confirmationStatus: "not_confirmed", source: "synthetic-demo" })).toBe(false);
    expect(isConfirmedBooking({ status: "confirmed", confirmationStatus: "not_confirmed", source: "verified-api" })).toBe(false);
    expect(isConfirmedBooking({ status: "confirmed", confirmationStatus: "confirmed", source: "synthetic-demo" })).toBe(false);
  });

  it("uses pending or failure copy for non-confirmed responses", () => {
    expect(bookingStatusMessage({ status: "requested", confirmationStatus: "not_confirmed", source: "synthetic-demo" })).toContain("Demo request pending");
    expect(bookingStatusMessage({ status: "rejected", confirmationStatus: "not_confirmed", source: "api" })).toContain("did not confirm");
  });
});
