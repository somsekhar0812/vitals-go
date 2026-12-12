import { apiBaseUrl } from "@/utils/api-base-url";
import { createApiClient } from "@vitalsgo/api-client";
import { isValidDate, type DoctorSlot } from "@/screens/doctor-profile/doctor-profile.logic";


export type DoctorSchedule = {
  items: DoctorSlot[];
  source: string;
  freshness: string | null;
  note: string;
  isDemo: boolean;
};

type SchedulePage = Pick<DoctorSchedule, "items"> & Partial<Omit<DoctorSchedule, "items">>;

export async function getDoctorSchedule(doctorId: string, date: string, signal: AbortSignal): Promise<DoctorSchedule> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(doctorId)) {
    throw new Error("This doctor link is invalid.");
  }
  if (!isValidDate(date)) throw new Error("Choose a valid appointment date.");
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Scheduling is not configured. Try again later.");
  const api = createApiClient({ baseUrl, fetch: (input, init) => fetch(input, { ...init, signal }) });
  const page = await api.doctors.slots<DoctorSlot>(doctorId, date) as SchedulePage;
  return {
    items: page.items,
    source: page.source ?? "Scheduling API",
    freshness: page.freshness ?? null,
    note: page.note ?? "Availability confirmation status is not supplied.",
    isDemo: page.isDemo === true
  };
}
