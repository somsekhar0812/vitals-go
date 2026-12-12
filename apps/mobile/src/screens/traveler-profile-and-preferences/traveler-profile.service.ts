import { apiBaseUrl } from "@/utils/api-base-url";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";
import type { Profile, ProfilePatch } from "@vitalsgo/contracts";


const accessTokenKey = "vitalsgo.accessToken";

async function authenticatedApi(signal?: AbortSignal) {
  const baseUrl = apiBaseUrl();
  const token = await SecureStore.getItemAsync(accessTokenKey);
  if (!baseUrl) throw new Error("Profile settings are unavailable because the API is not configured.");
  if (!token) throw new Error("Sign in to view and update your profile settings.");
  return createApiClient({ baseUrl, getAccessToken: () => token, fetch: (input, init) => fetch(input, { ...init, ...(signal ? { signal } : {}) }) });
}

export async function loadProfileSettings(signal: AbortSignal): Promise<Profile> {
  return (await authenticatedApi(signal)).me.get();
}

export async function saveProfileSettings(patch: ProfilePatch): Promise<Profile> {
  return (await authenticatedApi()).me.update(patch);
}

export function profileSettingsError(error: unknown, saving = false): string {
  if (error instanceof ApiClientError && error.statusCode === 401) return "Your session has expired. Sign in again before saving profile settings.";
  return error instanceof Error && error.message ? error.message : saving ? "Profile changes could not be saved. Your previous settings remain in place; retry when connected." : "Profile settings could not be loaded. Check your connection and retry.";
}
