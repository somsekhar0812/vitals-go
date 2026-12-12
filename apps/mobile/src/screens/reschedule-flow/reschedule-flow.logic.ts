import type { BookingRecord } from "@/screens/booking-success/booking-success.service";

function confirmed(record: BookingRecord): boolean {
  return record.status.toLowerCase() === "confirmed" &&
    record.confirmationStatus.toLowerCase() === "confirmed" &&
    record.source !== "synthetic-demo";
}

export function rescheduleUnavailableMessage(record: BookingRecord | null): string {
  if (!record) return "Appointment details are unavailable.";
  if (record.status.toLowerCase() === "cancelled") return "This appointment is cancelled and cannot be rescheduled.";
  if (!confirmed(record)) return "Only a confirmed appointment can be considered for rescheduling.";
  return "Rescheduling is not available yet. The appointment service does not support changing a booking or reserving a replacement time.";
}
