export function validateVisitReason(value: string): string | null {
  const length = value.trim().length;
  if (length < 5) return "Enter a brief reason using at least 5 characters.";
  if (length > 500) return "Keep the reason to 500 characters or fewer.";
  return null;
}

export function appointmentRequestNotice(source: string, status: string): string {
  if (source === "synthetic-demo") {
    return "Your request was received by the demo service. The provider has not confirmed this appointment.";
  }
  return "Your request was received. Appointment confirmation is not yet available.";
}

export function findExistingRequest<T extends { doctorId: string; slotId: string; date: string; status: string }>(
  requests: T[],
  selected: { doctorId: string; slotId: string; date: string }
): T | undefined {
  return requests.find((item) =>
    (item.status === "requested" || item.status === "confirmed") &&
    item.doctorId === selected.doctorId &&
    item.slotId === selected.slotId &&
    item.date === selected.date
  );
}
