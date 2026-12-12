export type BookingCategory = "upcoming" | "completed" | "cancelled" | "pending";

export type BookingItem = {
  id: string;
  reference: string;
  doctorId: string;
  doctorName: string;
  hospitalId: string;
  hospital: { name: string; address: string; city: string };
  slotId: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  status: string;
  source: string;
  confirmationStatus: string;
  message?: string;
  demoCategory?: BookingCategory;
};

export function bookingCategory(item: BookingItem, today: string): BookingCategory {
  if (item.source === "synthetic-demo") return item.demoCategory ?? "pending";
  const status = item.status.toLowerCase();
  if (status === "cancelled" || status === "canceled") return "cancelled";
  const confirmed = (status === "confirmed" || status === "completed") && item.confirmationStatus.toLowerCase() === "confirmed" && item.source !== "synthetic-demo";
  if (!confirmed) return "pending";
  return status === "completed" || item.date < today ? "completed" : "upcoming";
}

export function createDemoBookings(today: string): BookingItem[] {
  const dateAtOffset = (offset: number) => {
    const date = new Date(`${today}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  };
  const examples: Array<{ category: BookingCategory; doctor: string; hospital: string; city: string; offset: number }> = [
    { category: "upcoming", doctor: "Dr. Asha Mehta", hospital: "Harbor Health Clinic", city: "Pune", offset: 3 },
    { category: "upcoming", doctor: "Dr. Rahul Shah", hospital: "Cedar Medical Centre", city: "Mumbai", offset: 7 },
    { category: "completed", doctor: "Dr. Leena Rao", hospital: "Riverside Care", city: "Pune", offset: -8 },
    { category: "completed", doctor: "Dr. Kabir Nair", hospital: "Northview Clinic", city: "Mumbai", offset: -14 },
    { category: "cancelled", doctor: "Dr. Mira Joshi", hospital: "Greenway Hospital", city: "Pune", offset: -2 },
    { category: "cancelled", doctor: "Dr. Arjun Patel", hospital: "Cedar Medical Centre", city: "Mumbai", offset: 2 },
    { category: "pending", doctor: "Dr. Nisha Verma", hospital: "Harbor Health Clinic", city: "Pune", offset: 5 },
    { category: "pending", doctor: "Dr. Dev Iyer", hospital: "Riverside Care", city: "Mumbai", offset: 9 },
  ];
  return examples.map((example, index) => ({
    id: `demo-booking-${index + 1}`,
    reference: `DEMO-${String(index + 1).padStart(3, "0")}`,
    doctorId: `demo-doctor-${index + 1}`,
    doctorName: example.doctor,
    hospitalId: `demo-hospital-${index + 1}`,
    hospital: { name: example.hospital, address: "Sample address", city: example.city },
    slotId: `demo-slot-${index + 1}`,
    date: dateAtOffset(example.offset),
    startTime: "10:00",
    endTime: "10:30",
    timezone: "Asia/Kolkata",
    status: example.category,
    source: "synthetic-demo",
    confirmationStatus: "not_confirmed",
    demoCategory: example.category,
  }));
}

export function mergeBookings(current: BookingItem[], incoming: BookingItem[]): BookingItem[] {
  const byId = new Map(current.map((item) => [item.id, item]));
  for (const item of incoming) byId.set(item.id, item);
  return [...byId.values()];
}

export function bookingTabLabel(category: BookingCategory): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}
