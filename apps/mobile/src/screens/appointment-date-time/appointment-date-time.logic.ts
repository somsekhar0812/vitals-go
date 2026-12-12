import type { DoctorSlot } from "@/screens/doctor-profile/doctor-profile.logic";

export function freshAvailableSlots(slots: DoctorSlot[]): DoctorSlot[] {
  return slots.filter((slot) => slot.available);
}

export function recheckedSlot(slots: DoctorSlot[], slotId: string): DoctorSlot | null {
  return slots.find((slot) => slot.id === slotId && slot.available) ?? null;
}

export function freshnessLabel(value: string | null): string {
  if (!value) return "Freshness timestamp not supplied.";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Freshness timestamp unavailable.";
  return `Schedule source updated ${new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(date)} (Asia/Kolkata).`;
}
