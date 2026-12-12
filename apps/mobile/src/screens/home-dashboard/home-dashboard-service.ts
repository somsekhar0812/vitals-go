import { apiBaseUrl } from "@/utils/api-base-url";
import { createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";
import { isVerifiedUpcomingAppointment, type Appointment } from "./appointment-qualification";


export type UpcomingAppointment = Pick<Appointment, "id" | "doctorName" | "hospital" | "date" | "startTime">;

export async function loadUpcomingAppointment(today = new Date().toISOString().slice(0, 10)) {
  const baseUrl = apiBaseUrl();
  const token = await SecureStore.getItemAsync("vitalsgo.accessToken");
  if (!baseUrl || !token) throw new Error("Sign in and connect the app to load your appointments.");

  const api = createApiClient({ baseUrl, getAccessToken: () => token });
  const page = await api.appointments.mine<Appointment>({ page: 1, limit: 50 });
  return page.items
    .filter((appointment) => isVerifiedUpcomingAppointment(appointment, today))
    .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`))[0] ?? null;
}
