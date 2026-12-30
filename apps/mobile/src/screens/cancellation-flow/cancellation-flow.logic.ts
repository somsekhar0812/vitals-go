import type { BookingRecord } from "@/screens/booking-success/booking-success.service";

export function canCancel(record: BookingRecord): boolean {
  return ["requested", "confirmed"].includes(record.status.toLowerCase());
}

export function cancellationResultMessage(record: BookingRecord): string {
  return record.status.toLowerCase() === "cancelled"
    ? "The appointment service reports this request as cancelled."
    : `The appointment service returned status “${record.status}”. Cancellation is not confirmed.`;
}
