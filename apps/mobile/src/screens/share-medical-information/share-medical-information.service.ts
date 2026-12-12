import { apiBaseUrl } from "@/utils/api-base-url";
import { createApiClient } from "@vitalsgo/api-client";
import type { PublicAppConfig } from "@vitalsgo/contracts";


export async function getSharingConfig(signal: AbortSignal): Promise<PublicAppConfig> {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Sharing availability cannot be checked because the API is not configured.");
  return createApiClient({ baseUrl, fetch: (input, init) => fetch(input, { ...init, signal }) }).config();
}
