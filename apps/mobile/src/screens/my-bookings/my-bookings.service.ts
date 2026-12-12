import { apiBaseUrl } from "@/utils/api-base-url";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";
import type { Page } from "@vitalsgo/contracts";
import type { BookingItem } from "./my-bookings.logic";


export const bookingsPageSize = 20;

export async function loadBookings(page: number, signal: AbortSignal): Promise<Page<BookingItem> & { totalPages?: number }> {
  if (!Number.isSafeInteger(page) || page < 1) throw new Error("This bookings page is invalid.");
  const baseUrl = apiBaseUrl();
  const accessToken = await SecureStore.getItemAsync("vitalsgo.accessToken");
  if (!baseUrl) throw new Error("Bookings are unavailable because the API is not configured.");
  if (!accessToken) throw new Error("Sign in to view your bookings.");
  const api = createApiClient({
    baseUrl,
    getAccessToken: () => accessToken,
    fetch: (input, init) => fetch(input, { ...init, signal })
  });
  return api.appointments.mine<BookingItem>({ page, limit: bookingsPageSize }) as Promise<Page<BookingItem> & { totalPages?: number }>;
}

export function bookingsErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError && error.statusCode === 401) return "Your session has expired. Sign in again to reload your bookings.";
  if (error instanceof Error && error.message) return error.message;
  return "Bookings could not be loaded. Check your connection and try again.";
}
