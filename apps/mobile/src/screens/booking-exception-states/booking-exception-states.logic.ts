export type BookingExceptionKind = "unavailable-slot" | "pending-confirmation" | "booking-failure" | "timeout";

export function bookingExceptionKind(error: unknown): BookingExceptionKind {
  if (error && typeof error === "object" && "statusCode" in error && error.statusCode === 409) return "unavailable-slot";
  if (error instanceof TypeError || (error && typeof error === "object" && "name" in error && error.name === "AbortError")) return "timeout";
  return "booking-failure";
}

export function exceptionTitle(state: BookingExceptionKind): string {
  switch (state) {
    case "unavailable-slot": return "Time no longer available";
    case "pending-confirmation": return "Request pending";
    case "timeout": return "Request status uncertain";
    case "booking-failure": return "Request could not be completed";
  }
}

export function exceptionMessage(state: BookingExceptionKind): string {
  switch (state) {
    case "unavailable-slot": return "The scheduling service rejected this time or found a conflict. No replacement time was booked.";
    case "pending-confirmation": return "The appointment service returned a request, but has not confirmed the appointment.";
    case "timeout": return "The response was interrupted. A request may already exist; check for it before trying again.";
    case "booking-failure": return "The appointment request did not complete successfully. Check its status before retrying.";
  }
}
