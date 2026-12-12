export type DoctorSlot = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  available: boolean;
  timezone: string;
  source: string;
};

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function dateInIndia(date: Date): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function upcomingDates(now = new Date(), count = 7): string[] {
  const first = new Date(`${dateInIndia(now)}T12:00:00.000Z`);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(first);
    date.setUTCDate(date.getUTCDate() + index + 1);
    return date.toISOString().slice(0, 10);
  });
}

export function dateLabel(value: string): string {
  if (!isValidDate(value)) return "Invalid date";
  const date = new Date(`${value}T12:00:00+05:30`);
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", month: "short", day: "numeric" }).format(date);
}

export function availableDoctorSlots(slots: DoctorSlot[]): DoctorSlot[] {
  return slots.filter((slot) => slot.available);
}
