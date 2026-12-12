import { describe, expect, it } from "vitest";
import { isVerifiedUpcomingAppointment } from "./appointment-qualification";

const appointment = {
  id: "appointment-1",
  doctorName: "Dr Example",
  hospital: { name: "Care Center", city: "Pune" },
  date: "2026-11-05",
  startTime: "10:30",
  status: "confirmed",
  source: "provider-system",
  confirmationStatus: "confirmed"
};

describe("home appointment qualification", () => {
  it("shows only future, authoritatively confirmed bookings", () => {
    expect(isVerifiedUpcomingAppointment(appointment, "2026-10-28")).toBe(true);
    expect(isVerifiedUpcomingAppointment({ ...appointment, source: "synthetic-demo" }, "2026-10-28")).toBe(false);
    expect(isVerifiedUpcomingAppointment({ ...appointment, confirmationStatus: "not_confirmed" }, "2026-10-28")).toBe(false);
    expect(isVerifiedUpcomingAppointment({ ...appointment, date: "2026-10-27" }, "2026-10-28")).toBe(false);
    expect(isVerifiedUpcomingAppointment({ ...appointment, date: "2026-11-35" }, "2026-10-28")).toBe(false);
  });
});
