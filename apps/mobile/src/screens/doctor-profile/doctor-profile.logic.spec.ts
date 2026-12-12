import { describe, expect, it } from "vitest";
import { availableDoctorSlots, dateLabel, isValidDate, upcomingDates, type DoctorSlot } from "./doctor-profile.logic";

describe("doctor profile availability", () => {
  it("validates dates and generates the upcoming dates in the scheduling timezone", () => {
    expect(isValidDate("2026-02-28")).toBe(true);
    expect(isValidDate("2026-02-30")).toBe(false);
    expect(upcomingDates(new Date("2026-10-29T18:00:00.000Z"), 2)).toEqual(["2026-10-30", "2026-10-31"]);
    expect(dateLabel("2026-10-30")).toContain("Fri");
  });

  it("shows only slots the scheduling source marks available", () => {
    const slots: DoctorSlot[] = [
      { id: "s1", date: "2026-10-30", startTime: "10:00", endTime: "10:30", available: true, timezone: "Asia/Kolkata", source: "postgresql" },
      { id: "s2", date: "2026-10-30", startTime: "11:00", endTime: "11:30", available: false, timezone: "Asia/Kolkata", source: "postgresql" }
    ];
    expect(availableDoctorSlots(slots).map(({ id }) => id)).toEqual(["s1"]);
  });
});
