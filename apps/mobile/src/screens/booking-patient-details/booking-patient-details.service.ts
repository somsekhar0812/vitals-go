import { apiBaseUrl } from "@/utils/api-base-url";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";
import type { Profile } from "@vitalsgo/contracts";
import { isValidDate } from "@/screens/doctor-profile/doctor-profile.logic";
import { findExistingRequest, validateVisitReason } from "./booking-patient-details.logic";


const accessTokenKey = "vitalsgo.accessToken";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type BookingAppointment = {
  id: string;
  reference?: string;
  doctorId: string;
  slotId: string;
  date: string;
  status: string;
  source: string;
  confirmationStatus: string;
};

async function authenticatedApi() {
  const baseUrl = apiBaseUrl();
  const accessToken = await SecureStore.getItemAsync(accessTokenKey);
  if (!baseUrl) throw new Error("Appointment requests are unavailable because the API is not configured.");
  if (!accessToken) throw new Error("Your session is missing. Sign in before sending an appointment request.");
  return createApiClient({ baseUrl, getAccessToken: () => accessToken });
}

export async function loadBookingProfile(): Promise<Profile> {
  return (await authenticatedApi()).me.get();
}

export async function sendAppointmentRequest(input: {
  doctorId: string;
  slotId: string;
  date: string;
  reason: string;
}): Promise<{ appointment: BookingAppointment; recovered: boolean }> {
  if (!uuid.test(input.doctorId) || !uuid.test(input.slotId) || !isValidDate(input.date)) {
    throw new Error("The selected doctor, time, or date is invalid. Return to the schedule and choose again.");
  }
  const reasonError = validateVisitReason(input.reason);
  if (reasonError) throw new Error(reasonError);
  const api = await authenticatedApi();
  const existing = await api.appointments.mine<BookingAppointment>({ page: 1, limit: 100 });
  const previousRequest = findExistingRequest(existing.items, input);
  if (previousRequest) return { appointment: previousRequest, recovered: true };
  const appointment = await api.appointments.create<BookingAppointment>({
    doctorId: input.doctorId,
    slotId: input.slotId,
    date: input.date,
    reason: input.reason.trim()
  });
  return { appointment, recovered: false };
}

export function bookingErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError && error.statusCode === 401) {
    return "Your session has expired. Your visit reason remains on this screen. Sign in again before retrying.";
  }
  if (error instanceof ApiClientError && error.statusCode === 409) {
    return "This time is no longer available or conflicts with another appointment. Return to the schedule and choose another time.";
  }
  if (error instanceof ApiClientError && error.statusCode >= 500) {
    return "The appointment service is temporarily unavailable. Your request status may be uncertain; retry will first check for an existing request.";
  }
  if (error instanceof Error && error.message) return error.message;
  return "The appointment request could not be sent. Check your connection and retry.";
}
