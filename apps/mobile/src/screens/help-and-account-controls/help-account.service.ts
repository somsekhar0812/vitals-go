import { apiBaseUrl } from "@/utils/api-base-url";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";

const accessTokenKey = "vitalsgo.accessToken";

export type SupportTicket = { id: string; subject: string; status: string; updatedAt: string };
export type SubmittedTicket = { id: string; subject: string; status: string; createdAt: string };

async function authenticatedApi(signal?: AbortSignal) {
  const baseUrl = apiBaseUrl();
  const token = await SecureStore.getItemAsync(accessTokenKey);
  if (!baseUrl) throw new Error("Account support is unavailable because the API is not configured.");
  if (!token) throw new Error("Sign in to contact support or manage your session.");
  return createApiClient({ baseUrl, getAccessToken: () => token, fetch: (input, init) => fetch(input, { ...init, ...(signal ? { signal } : {}) }) });
}

export async function loadSupportTickets(signal: AbortSignal): Promise<SupportTicket[]> {
  const result = await (await authenticatedApi(signal)).supportTickets.listMine<{ items: SupportTicket[] }>();
  return Array.isArray(result.items) ? result.items : [];
}

export async function submitSupportTicket(subject: string, message: string): Promise<SubmittedTicket> {
  return (await authenticatedApi()).supportTickets.create<SubmittedTicket>({ subject, message });
}

export async function revokeCurrentSession(): Promise<void> {
  const api = await authenticatedApi();
  try {
    await api.auth.logout();
  } catch (error) {
    // Already ended on the server: still sign out on this phone.
    if (!(error instanceof ApiClientError) || error.statusCode !== 401) throw error;
  }
  await SecureStore.deleteItemAsync(accessTokenKey);
}

export function accountActionError(error: unknown): string {
  if (error instanceof ApiClientError && error.statusCode === 401) return "Your session has expired. Sign in again to continue.";
  return error instanceof Error && error.message ? error.message : "The request could not be completed. Check your connection and retry.";
}
