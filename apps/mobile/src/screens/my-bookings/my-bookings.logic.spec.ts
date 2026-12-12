import { describe, expect, it } from "vitest";
import { bookingCategory, createDemoBookings, mergeBookings, type BookingItem } from "./my-bookings.logic";

const item: BookingItem = {
  id: "a1", reference: "VG-1", doctorId: "d1", doctorName: "Doctor", hospitalId: "h1",
  hospital: { name: "Clinic", address: "Main Road", city: "Pune" }, slotId: "s1", date: "2026-10-30",
  startTime: "10:00", endTime: "10:30", timezone: "Asia/Kolkata", status: "confirmed", source: "api", confirmationStatus: "confirmed"
};

describe("my bookings", () => {
  it("groups only confirmed non-demo records as upcoming or completed", () => {
    expect(bookingCategory(item, "2026-10-29")).toBe("upcoming");
    expect(bookingCategory({ ...item, status: "completed" }, "2026-10-29")).toBe("completed");
    expect(bookingCategory({ ...item, date: "2026-10-28" }, "2026-10-29")).toBe("completed");
    expect(bookingCategory({ ...item, status: "requested", confirmationStatus: "not_confirmed", source: "synthetic-demo" }, "2026-10-29")).toBe("pending");
    expect(bookingCategory({ ...item, source: "synthetic-demo" }, "2026-10-29")).toBe("pending");
  });

  it("keeps cancelled records separate and merges pages without duplicates", () => {
    expect(bookingCategory({ ...item, status: "cancelled" }, "2026-10-29")).toBe("cancelled");
    expect(mergeBookings([item], [{ ...item, status: "cancelled" }])).toHaveLength(1);
    expect(mergeBookings([item], [{ ...item, id: "a2" }])).toHaveLength(2);
  });

  it("provides two clearly synthetic examples for each filter category", () => {
    const examples = createDemoBookings("2026-10-29");
    expect(examples).toHaveLength(8);
    for (const category of ["upcoming", "completed", "cancelled", "pending"] as const) {
      expect(examples.filter((example) => bookingCategory(example, "2026-10-29") === category)).toHaveLength(2);
    }
    expect(examples.every((example) => example.source === "synthetic-demo" && example.confirmationStatus === "not_confirmed")).toBe(true);
  });
});
