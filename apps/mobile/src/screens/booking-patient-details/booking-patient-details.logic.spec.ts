import { describe, expect, it } from "vitest";
import { appointmentRequestNotice, findExistingRequest, validateVisitReason } from "./booking-patient-details.logic";

describe("booking patient detail validation and status copy", () => {
  it("requires a concise visit reason within the API limit", () => {
    expect(validateVisitReason("   ")).toContain("at least 5");
    expect(validateVisitReason("Pain")).toContain("at least 5");
    expect(validateVisitReason("Routine consultation")).toBeNull();
    expect(validateVisitReason("x".repeat(501))).toContain("500 characters");
  });

  it("does not present a synthetic request as confirmed", () => {
    expect(appointmentRequestNotice("synthetic-demo", "requested")).toContain("not confirmed");
    expect(appointmentRequestNotice("api", "pending")).toContain("not yet available");
  });

  it("reuses matching active requests after an uncertain network response", () => {
    const selected = { doctorId: "doctor", slotId: "slot", date: "2026-10-30" };
    const requests = [
      { ...selected, status: "cancelled", id: "old" },
      { ...selected, status: "requested", id: "existing" },
      { doctorId: "other", slotId: "slot", date: selected.date, status: "requested", id: "other-doctor" }
    ];
    expect(findExistingRequest(requests, selected)?.id).toBe("existing");
    expect(findExistingRequest(requests.slice(0, 1), selected)).toBeUndefined();
  });
});
