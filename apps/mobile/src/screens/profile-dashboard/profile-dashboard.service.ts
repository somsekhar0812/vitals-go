import { apiBaseUrl } from "@/utils/api-base-url";
import { createApiClient } from "@vitalsgo/api-client";
import type { Page, Profile } from "@vitalsgo/contracts";
import * as SecureStore from "@/utils/secure-storage";


export type RecentBooking = {
  id: string;
  doctorName: string;
  hospital: { name: string; city: string };
  date: string;
  startTime: string;
  status: string;
  confirmationStatus: string;
};

export async function loadProfileOverview(signal: AbortSignal) {
  const token = await SecureStore.getItemAsync("vitalsgo.accessToken");
  if (!token) return { guest: true as const, profile: null, booking: null, bookingError: null };

  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Profile is unavailable because the API is not configured.");
  const api = createApiClient({ baseUrl, getAccessToken: () => token, fetch: (input, init) => fetch(input, { ...init, signal }) });
  const [profileResult, bookingResult] = await Promise.allSettled([
    api.me.get(),
    api.appointments.mine<RecentBooking>({ page: 1, limit: 1 }),
  ]);
  if (profileResult.status === "rejected") throw profileResult.reason;

  return {
    guest: false as const,
    profile: profileResult.value as Profile,
    booking: bookingResult.status === "fulfilled" ? bookingResult.value.items[0] ?? null : null,
    bookingError: bookingResult.status === "rejected" ? "Recent bookings could not be loaded. Retry to check your history." : null,
  };
}
