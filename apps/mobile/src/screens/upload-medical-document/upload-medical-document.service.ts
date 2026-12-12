import { apiBaseUrl } from "@/utils/api-base-url";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import type { PublicAppConfig } from "@vitalsgo/contracts";


export async function getUploadServiceConfig(signal: AbortSignal): Promise<PublicAppConfig> {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Upload availability cannot be checked because the API is not configured.");
  const api = createApiClient({ baseUrl, fetch: (input, init) => fetch(input, { ...init, signal }) });
  return api.config();
}

export function uploadConfigError(error: unknown): string {
  if (error instanceof ApiClientError && error.statusCode === 401) return "Your session has expired. Sign in again before checking upload availability.";
  if (error instanceof Error && error.message) return error.message;
  return "Upload availability could not be checked. Check your connection and retry.";
}
