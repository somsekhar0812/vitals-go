import { describe, expect, it } from "vitest";
import { freshnessLabel, freshAvailableSlots, recheckedSlot } from "./appointment-date-time.logic";
import type { DoctorSlot } from "@/screens/doctor-profile/doctor-profile.logic";

const slots: DoctorSlot[] = [
  { id: "slot-a", date: "2026-10-30", startTime: "10:00", endTime: "10:30", available: true, timezone: "Asia/Kolkata", source: "postgresql" },
  { id: "slot-b", date: "2026-10-30", startTime: "11:00", endTime: "11:30", available: false, timezone: "Asia/Kolkata", source: "postgresql" }
];

describe("appointment date and time logic", () => {
  it("shows available slots and rejects a slot that became stale", () => {
    expect(freshAvailableSlots(slots).map(({ id }) => id)).toEqual(["slot-a"]);
    expect(recheckedSlot(slots, "slot-a")?.id).toBe("slot-a");
    expect(recheckedSlot([{ ...slots[0], available: false }], "slot-a")).toBeNull();
    expect(recheckedSlot(slots, "missing")).toBeNull();
  });

  it("labels supplied and missing freshness accurately", () => {
    expect(freshnessLabel(null)).toBe("Freshness timestamp not supplied.");
    expect(freshnessLabel("invalid")).toBe("Freshness timestamp unavailable.");
    expect(freshnessLabel("2026-10-30T04:00:00.000Z")).toContain("Asia/Kolkata");
  });
});
