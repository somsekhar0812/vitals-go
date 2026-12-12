export function suppliedFeeLabel(fee: string | number | null | undefined, confirmed: boolean): string {
  if (!confirmed || fee === null || fee === undefined || String(fee).trim() === "") return "Fee not supplied.";
  return `₹${fee}`;
}

export function bookingRequirements(): string[] {
  return [
    "Choose a provider and an appointment date/time.",
    "Scheduling entries are not provider-confirmed; the booking service must recheck a slot before a request is placed."
  ];
}
