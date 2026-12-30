import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import { apiBaseUrl } from "./api-base-url";
import * as SecureStore from "./secure-storage";

export async function authenticatedApi(signal?: AbortSignal) {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("VitalsGo is not connected to its server.");
  const token = await SecureStore.getItemAsync("vitalsgo.accessToken");
  if (!token) throw new Error("Sign in to continue.");
  return createApiClient({ baseUrl, getAccessToken: () => token, fetch: (input, init) => fetch(input, { ...init, ...(signal ? { signal } : {}) }) });
}

export function requestErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.statusCode === 401 ? "Your session has expired. Sign in again to continue." : error.message;
  // Network failures arrive as TypeError with a technical message.
  if (error instanceof Error && error.message && !(error instanceof TypeError)) return error.message;
  return "VitalsGo could not be reached. Check your connection and try again.";
}
