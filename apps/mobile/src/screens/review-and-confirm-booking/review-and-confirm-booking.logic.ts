export function bookingStatusLabel(status: string, confirmationStatus: string, source: string): string {
  if (source === "synthetic-demo") return "Pending request · demo service · provider not confirmed";
  if (status === "confirmed" && confirmationStatus === "confirmed") return "Confirmed by the booking service";
  return "Request received · confirmation pending";
}

export function unavailableChargeLabel(value: string | number | null | undefined): string {
  if (value === null || value === undefined || String(value).trim() === "") return "Fee not supplied by the provider/API.";
  return `Fee supplied by source: ₹${value}.`;
}
