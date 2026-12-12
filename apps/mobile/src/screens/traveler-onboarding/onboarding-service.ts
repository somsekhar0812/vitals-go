import { apiBaseUrl } from "@/utils/api-base-url";
import { createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";
import type { Profile, ProfilePatch } from "@vitalsgo/contracts";


const accessTokenKey = "vitalsgo.accessToken";

async function authenticatedClient() {
  const baseUrl = apiBaseUrl();
  const accessToken = await SecureStore.getItemAsync(accessTokenKey);
  if (!baseUrl) throw new Error("Profile setup is unavailable because the API is not configured.");
  if (!accessToken) throw new Error("Sign in is required before your profile can be saved.");
  return createApiClient({ baseUrl, getAccessToken: () => accessToken });
}

export async function loadTravelerProfile(): Promise<Profile> {
  const api = await authenticatedClient();
  return api.me.get();
}

export async function saveTravelerProfile(patch: ProfilePatch): Promise<Profile> {
  const api = await authenticatedClient();
  return api.me.update(patch);
}
