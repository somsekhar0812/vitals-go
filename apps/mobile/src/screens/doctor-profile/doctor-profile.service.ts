import { apiBaseUrl } from "@/utils/api-base-url";
import { createApiClient } from "@vitalsgo/api-client";
import { isValidDate, type DoctorSlot } from "./doctor-profile.logic";


export type DoctorProfile = {
  id: string;
  name: string;
  specialty: { id: string; name: string } | null;
  qualifications: string | null;
  languages: string[];
  hospital: { id: string; name: string; city: string };
  status: string;
  source: string;
  isDemo: boolean;
};

function client(signal: AbortSignal) {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Doctor profiles are not configured.");
  return createApiClient({ baseUrl, fetch: (input, init) => fetch(input, { ...init, signal }) });
}

export async function getDoctorProfile(doctorId: string, signal: AbortSignal): Promise<DoctorProfile> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(doctorId)) {
    throw new Error("This doctor link is invalid.");
  }
  return client(signal).doctors.get<DoctorProfile>(doctorId);
}

export async function getDoctorSlots(doctorId: string, date: string, signal: AbortSignal): Promise<DoctorSlot[]> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(doctorId)) {
    throw new Error("This doctor link is invalid.");
  }
  if (!isValidDate(date)) {
    throw new Error("Choose a valid appointment date.");
  }
  return (await client(signal).doctors.slots<DoctorSlot>(doctorId, date)).items;
}
