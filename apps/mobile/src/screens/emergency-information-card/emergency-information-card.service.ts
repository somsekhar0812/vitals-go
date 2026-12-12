import { apiBaseUrl } from "@/utils/api-base-url";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";
import type { Profile } from "@vitalsgo/contracts";


export async function loadEmergencyCardProfile(signal: AbortSignal): Promise<Profile> {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Your profile is unavailable because the API is not configured.");
  const token = await SecureStore.getItemAsync("vitalsgo.accessToken");
  if (!token) throw new Error("Sign in to build a preview from your profile.");
  return createApiClient({ baseUrl, getAccessToken: () => token, fetch: (input, init) => fetch(input, { ...init, signal }) }).me.get();
}

export function emergencyCardProfileError(error: unknown): string {
  if (error instanceof ApiClientError && error.statusCode === 401) return "Your session has expired. Sign in again to view your profile details.";
  return error instanceof Error && error.message ? error.message : "Your profile could not be loaded. Check your connection and retry.";
}
