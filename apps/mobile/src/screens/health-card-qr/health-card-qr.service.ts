import { apiBaseUrl } from "@/utils/api-base-url";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";
import type { Profile } from "@vitalsgo/contracts";


export async function loadHealthCardProfile(signal: AbortSignal): Promise<Profile> {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Profile summary is unavailable because the API is not configured.");
  const token = await SecureStore.getItemAsync("vitalsgo.accessToken");
  if (!token) throw new Error("Sign in to view your profile summary.");
  const api = createApiClient({ baseUrl, getAccessToken: () => token, fetch: (input, init) => fetch(input, { ...init, signal }) });
  return api.me.get();
}

export function healthCardProfileError(error: unknown): string {
  if (error instanceof ApiClientError && error.statusCode === 401) return "Your session has expired. Sign in again to view your profile summary.";
  if (error instanceof Error && error.message) return error.message;
  return "Profile summary could not be loaded. Check your connection and retry.";
}
