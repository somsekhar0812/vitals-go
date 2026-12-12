import { apiBaseUrl } from "@/utils/api-base-url";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";


const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type BookingRecord = {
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
};

export async function getBookingRecord(appointmentId: string, signal: AbortSignal): Promise<BookingRecord> {
  if (!uuid.test(appointmentId)) throw new Error("This appointment reference is invalid.");
  const baseUrl = apiBaseUrl();
  const accessToken = await SecureStore.getItemAsync("vitalsgo.accessToken");
  if (!baseUrl) throw new Error("Appointment status is unavailable because the API is not configured.");
  if (!accessToken) throw new Error("Your session is missing. Sign in before checking appointment status.");
  const api = createApiClient({
    baseUrl,
    getAccessToken: () => accessToken,
    fetch: (input, init) => fetch(input, { ...init, signal })
  });
  return api.appointments.get<BookingRecord>(appointmentId);
}

export function bookingStatusErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError && error.statusCode === 401) return "Your session has expired. Sign in again before refreshing this appointment status.";
  if (error instanceof ApiClientError && error.statusCode === 404) return "The appointment request was not found for this account.";
  if (error instanceof Error && error.message) return error.message;
  return "Appointment status could not be loaded. Check your connection and retry.";
}
