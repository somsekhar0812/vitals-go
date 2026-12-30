export type BookingStatusRecord = {
  status: string;
  confirmationStatus: string;
  source: string;
};

export function isConfirmedBooking(appointment: BookingStatusRecord): boolean {
  return appointment.status.toLowerCase() === "confirmed" &&
    appointment.confirmationStatus.toLowerCase() === "confirmed" &&
    appointment.source !== "synthetic-demo";
}

export function bookingStatusMessage(appointment: BookingStatusRecord): string {
  if (isConfirmedBooking(appointment)) return "Appointment confirmed by the booking service.";
  if (appointment.source === "synthetic-demo" && appointment.status.toLowerCase() === "requested") return "Demo request pending · this is a sample hospital, so no real visit is booked.";
  if (appointment.source === "synthetic-demo" && appointment.status.toLowerCase() === "confirmed") return "Confirmed by a sample hospital. This is not a real appointment.";
  if (appointment.status.toLowerCase() === "cancelled") return "This appointment request is cancelled.";
  if (appointment.status.toLowerCase() === "rejected") return "The booking service did not confirm this appointment.";
  return "Request received · appointment confirmation is pending.";
}
