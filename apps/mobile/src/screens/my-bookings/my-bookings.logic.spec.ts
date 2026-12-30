import { describe, expect, it } from "vitest";
import { bookingCategory, bookingStatusText, mergeBookings, type BookingItem } from "./my-bookings.logic";

const item: BookingItem = {
  id: "a1", reference: "VG-1", doctorId: "d1", doctorName: "Doctor", hospitalId: "h1",
  hospital: { name: "Clinic", address: "Main Road", city: "Pune" }, slotId: "s1", date: "2026-10-30",
  startTime: "10:00", endTime: "10:30", timezone: "Asia/Kolkata", status: "confirmed", source: "api", confirmationStatus: "confirmed"
};

describe("my bookings", () => {
  it("groups bookings by what the hospital said", () => {
    expect(bookingCategory(item, "2026-10-29")).toBe("upcoming");
    expect(bookingCategory({ ...item, status: "completed" }, "2026-10-29")).toBe("completed");
    expect(bookingCategory({ ...item, date: "2026-10-28" }, "2026-10-29")).toBe("completed");
    expect(bookingCategory({ ...item, status: "requested", confirmationStatus: "not_confirmed", source: "synthetic-demo" }, "2026-10-29")).toBe("pending");
    expect(bookingCategory({ ...item, confirmationStatus: "not_confirmed" }, "2026-10-29")).toBe("pending");
    expect(bookingCategory({ ...item, status: "rejected", confirmationStatus: "not_confirmed" }, "2026-10-29")).toBe("cancelled");
  });

  it("keeps cancelled records separate and merges pages without duplicates", () => {
    expect(bookingCategory({ ...item, status: "cancelled" }, "2026-10-29")).toBe("cancelled");
    expect(mergeBookings([item], [{ ...item, status: "cancelled" }])).toHaveLength(1);
    expect(mergeBookings([item], [{ ...item, id: "a2" }])).toHaveLength(2);
  });

  it("always labels sample bookings, even when confirmed", () => {
    const sample = { ...item, source: "synthetic-demo", confirmationStatus: "confirmed_by_hospital_staff" };
    expect(bookingCategory(sample, "2026-10-29")).toBe("upcoming");
    expect(bookingStatusText(sample)).toMatch(/^Sample · Confirmed/);
    expect(bookingStatusText(item)).toBe("Confirmed by the hospital");
  });
});
