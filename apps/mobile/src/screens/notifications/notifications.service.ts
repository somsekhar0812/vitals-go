import { apiBaseUrl } from "@/utils/api-base-url";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";
import type { Page } from "@vitalsgo/contracts";
import type { NotificationItem } from "./notifications.logic";


export async function loadNotifications(signal: AbortSignal): Promise<Page<NotificationItem>> {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Notification history is unavailable because the API is not configured.");
  const token = await SecureStore.getItemAsync("vitalsgo.accessToken");
  if (!token) throw new Error("Sign in to view your notifications.");
  const api = createApiClient({ baseUrl, getAccessToken: () => token, fetch: (input, init) => fetch(input, { ...init, signal }) });
  return api.notifications.list<NotificationItem>({ page: 1, limit: 50 });
}

export function notificationServiceStatus(error: unknown): number | null {
  return error instanceof ApiClientError ? error.statusCode : null;
}
