export type BookingCategory = "upcoming" | "completed" | "cancelled" | "pending";

export type BookingItem = {
  id: string;
  reference: string;
  doctorId: string;
  doctorName: string;
  hospitalId: string;
  hospital: { name: string; address: string; city: string };
  slotId: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  status: string;
  source: string;
  confirmationStatus: string;
  message?: string;
};

const CONFIRMED = ["confirmed", "confirmed_by_hospital_staff"];

/** Grouped by what the hospital said. Sample bookings are grouped the same way but always labelled. */
export function bookingCategory(item: BookingItem, today: string): BookingCategory {
  const status = item.status.toLowerCase();
  if (["cancelled", "canceled", "rejected"].includes(status)) return "cancelled";
  if (status === "completed") return "completed";
  if (status !== "confirmed" || !CONFIRMED.includes(item.confirmationStatus.toLowerCase())) return "pending";
  return item.date < today ? "completed" : "upcoming";
}

export function bookingStatusText(item: BookingItem): string {
  const text = { requested: "Waiting for the hospital", confirmed: "Confirmed by the hospital", cancelled: "Cancelled", rejected: "Not accepted by the hospital", completed: "Completed" }[item.status.toLowerCase()] ?? item.status;
  return item.source === "synthetic-demo" ? `Sample · ${text}` : text;
}

export function mergeBookings(current: BookingItem[], incoming: BookingItem[]): BookingItem[] {
  const byId = new Map(current.map((item) => [item.id, item]));
  for (const item of incoming) byId.set(item.id, item);
  return [...byId.values()];
}

export function bookingTabLabel(category: BookingCategory): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}
