import type { BookingRecord } from "@/screens/booking-success/booking-success.service";

/** Mirrors the server rule, which has the final say: pending requests, or confirmed visits still to come. */
export function rescheduleProblem(record: Pick<BookingRecord, "status">): string | null {
  const status = record.status.toLowerCase();
  if (status === "requested" || status === "confirmed") return null;
  return status === "cancelled" ? "This appointment is cancelled, so it cannot be moved." : "This appointment can no longer be moved.";
}
