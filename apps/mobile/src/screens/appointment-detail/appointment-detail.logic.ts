import type { BookingRecord } from "@/screens/booking-success/booking-success.service";

export function canCancelAppointment(record: BookingRecord): boolean {
  return ["requested", "confirmed"].includes(record.status.toLowerCase());
}

export function canShowConfirmedActions(record: BookingRecord): boolean {
  return record.status.toLowerCase() === "confirmed" &&
    record.confirmationStatus.toLowerCase() === "confirmed" &&
    record.source !== "synthetic-demo";
}

export function appointmentStatusLabel(record: BookingRecord): string {
  if (canShowConfirmedActions(record)) return "Confirmed";
  switch (record.status.toLowerCase()) {
    case "confirmed": return record.source === "synthetic-demo" ? "Confirmed (sample hospital)" : "Status: confirmed";
    case "completed": return "Completed";
    case "cancelled": return "Cancelled";
    case "expired": return "Expired";
    case "rejected": return "Not confirmed";
    case "requested": return "Request pending";
    default: return "Status: " + record.status;
  }
}
