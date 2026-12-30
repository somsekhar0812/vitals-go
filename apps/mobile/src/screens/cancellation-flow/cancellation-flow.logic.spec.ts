import { describe, expect, it } from "vitest";
import type { BookingRecord } from "@/screens/booking-success/booking-success.service";
import { canCancel, cancellationResultMessage } from "./cancellation-flow.logic";

const record = (status: string): BookingRecord => ({
  id: "id", reference: "ref", doctorId: "doctor", doctorName: "Provider", hospitalId: "hospital",
  hospital: { name: "Clinic", address: "Address", city: "City" }, slotId: "slot", date: "2026-10-30",
  startTime: "10:00", endTime: "10:30", timezone: "Asia/Kolkata", status, source: "synthetic-demo", confirmationStatus: "not_confirmed"
});

describe("cancellation flow", () => {
  it("allows cancellation while the server status is requested or confirmed", () => {
    expect(canCancel(record("requested"))).toBe(true);
    expect(canCancel(record("cancelled"))).toBe(false);
    expect(canCancel(record("confirmed"))).toBe(true);
    expect(canCancel(record("completed"))).toBe(false);
  });

  it("reports success only for the cancelled status", () => {
    expect(cancellationResultMessage(record("cancelled"))).toMatch(/reports this request as cancelled/);
    expect(cancellationResultMessage(record("requested"))).toMatch(/not confirmed/);
  });
});
