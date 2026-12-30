import { describe, expect, it } from "vitest";
import { appointmentStatusLabel, canCancelAppointment, canShowConfirmedActions } from "./appointment-detail.logic";
import type { BookingRecord } from "@/screens/booking-success/booking-success.service";

const record = (status: string, source = "provider", confirmationStatus = "confirmed"): BookingRecord => ({
  id: "id", reference: "ref", doctorId: "doctor", doctorName: "Provider", hospitalId: "hospital",
  hospital: { name: "Clinic", address: "Address", city: "City" }, slotId: "slot", date: "2026-10-30",
  startTime: "10:00", endTime: "10:30", timezone: "Asia/Kolkata", status, source, confirmationStatus
});

describe("appointment detail eligibility", () => {
  it("offers cancellation only for pending requests", () => {
    expect(canCancelAppointment(record("requested"))).toBe(true);
    expect(canCancelAppointment(record("confirmed"))).toBe(true);
    expect(canCancelAppointment(record("completed"))).toBe(false);
    expect(canCancelAppointment(record("cancelled"))).toBe(false);
  });

  it("requires explicit non-demo confirmation for facility actions", () => {
    expect(canShowConfirmedActions(record("confirmed"))).toBe(true);
    expect(canShowConfirmedActions(record("requested", "synthetic-demo", "not_confirmed"))).toBe(false);
    expect(canShowConfirmedActions(record("confirmed", "provider", "pending"))).toBe(false);
  });

  it("labels cancelled and expired records explicitly", () => {
    expect(appointmentStatusLabel(record("cancelled"))).toBe("Cancelled");
    expect(appointmentStatusLabel(record("expired"))).toBe("Expired");
  });
});
