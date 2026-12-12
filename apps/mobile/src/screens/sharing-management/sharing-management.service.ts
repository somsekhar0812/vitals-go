import { apiBaseUrl } from "@/utils/api-base-url";
import { createApiClient } from "@vitalsgo/api-client";
import type { PublicAppConfig } from "@vitalsgo/contracts";


export async function getSharingManagementConfig(signal: AbortSignal): Promise<PublicAppConfig> {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Sharing status is unavailable because the API is not configured.");
  return createApiClient({ baseUrl, fetch: (input, init) => fetch(input, { ...init, signal }) }).config();
}
