import { describe, expect, it } from "vitest";
import { rescheduleUnavailableMessage } from "./reschedule-flow.logic";
import type { BookingRecord } from "@/screens/booking-success/booking-success.service";

const record = (status: string, source = "provider", confirmationStatus = "confirmed"): BookingRecord => ({
  id: "id", reference: "ref", doctorId: "doctor", doctorName: "Provider", hospitalId: "hospital",
  hospital: { name: "Clinic", address: "Address", city: "City" }, slotId: "slot", date: "2026-10-30",
  startTime: "10:00", endTime: "10:30", timezone: "Asia/Kolkata", status, source, confirmationStatus
});

describe("reschedule availability", () => {
  it("does not offer a change for pending or cancelled records", () => {
    expect(rescheduleUnavailableMessage(record("requested", "synthetic-demo", "not_confirmed"))).toMatch(/Only a confirmed/);
    expect(rescheduleUnavailableMessage(record("cancelled"))).toMatch(/cancelled/);
  });

  it("states that the server does not support rescheduling", () => {
    expect(rescheduleUnavailableMessage(record("confirmed"))).toMatch(/does not support changing/);
    expect(rescheduleUnavailableMessage(null)).toMatch(/unavailable/);
  });
});
