import { apiBaseUrl } from "@/utils/api-base-url";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";
import type { BookingRecord } from "@/screens/booking-success/booking-success.service";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function appointmentApi(signal: AbortSignal) {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Appointment status is unavailable because the API is not configured.");
  return SecureStore.getItemAsync("vitalsgo.accessToken").then((accessToken) => {
    if (!accessToken) throw new Error("Your session is missing. Sign in before checking this appointment.");
    return createApiClient({ baseUrl, getAccessToken: () => accessToken, fetch: (input, init) => fetch(input, { ...init, signal }) });
  });
}

function validateId(id: string) {
  if (!uuid.test(id)) throw new Error("This appointment reference is invalid.");
}

export async function getAppointmentDetail(id: string, signal: AbortSignal): Promise<BookingRecord> {
  validateId(id);
  return (await appointmentApi(signal)).appointments.get<BookingRecord>(id);
}

export async function cancelAppointmentRequest(id: string, signal: AbortSignal): Promise<BookingRecord> {
  validateId(id);
  return (await appointmentApi(signal)).appointments.cancel<BookingRecord>(id);
}

export function appointmentDetailErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError && error.statusCode === 401) return "Your session has expired. Sign in again, then refresh this appointment.";
  if (error instanceof ApiClientError && error.statusCode === 404) return "This appointment record was not found or is no longer available.";
  if (error instanceof ApiClientError && error.statusCode === 409) return "The appointment status changed. Refresh to see the latest status.";
  if (error instanceof Error && error.message) return error.message;
  return "Appointment details could not be loaded. Check your connection and retry.";
}
