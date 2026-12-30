import { apiBaseUrl } from "@/utils/api-base-url";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";
import type { MedicalDocumentMetadata } from "./medical-locker-dashboard.logic";

type Page = { items: unknown[]; total?: unknown; dataSource?: unknown; isDemo?: unknown };
export type MedicalLockerInventory = { available: boolean; items: MedicalDocumentMetadata[]; total: number; source: string; isDemo: boolean };

function isMetadata(value: unknown): value is MedicalDocumentMetadata {
  return value !== null && typeof value === "object" &&
    "id" in value && typeof value.id === "string" &&
    "title" in value && typeof value.title === "string" &&
    "category" in value && typeof value.category === "string";
}

function pageItems(page: Page): MedicalDocumentMetadata[] {
  return Array.isArray(page.items) ? page.items.filter(isMetadata).map(({ id, title, category, source }) => ({ id, title, category, ...(typeof source === "string" ? { source } : {}) })) : [];
}

export async function loadMedicalLockerInventory(signal: AbortSignal): Promise<MedicalLockerInventory> {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Medical Locker is unavailable because the API is not configured.");
  const api = createApiClient({ baseUrl, fetch: (input, init) => fetch(input, { ...init, signal }) });
  const config = await api.config();
  if (!config.features.medicalDocumentStorage) return { available: false, items: [], total: 0, source: "feature unavailable", isDemo: false };

  const accessToken = await SecureStore.getItemAsync("vitalsgo.accessToken");
  if (!accessToken) throw new Error("Your session is missing. Sign in to access private medical records.");
  const authenticatedApi = createApiClient({ baseUrl, getAccessToken: () => accessToken, fetch: (input, init) => fetch(input, { ...init, signal }) });
  let pageNumber = 1;
  let page = await authenticatedApi.medicalDocuments.list<unknown>({ page: pageNumber, limit: 100 }) as Page;
  const total = typeof page.total === "number" && Number.isSafeInteger(page.total) && page.total >= 0 ? page.total : pageItems(page).length;
  const items = pageItems(page);
  while (items.length < total && pageNumber < Math.ceil(total / 100)) {
    pageNumber += 1;
    page = await authenticatedApi.medicalDocuments.list<unknown>({ page: pageNumber, limit: 100 }) as Page;
    items.push(...pageItems(page));
  }
  return {
    available: true,
    items,
    total,
    source: typeof page.dataSource === "string" ? page.dataSource : "authenticated document metadata",
    isDemo: page.isDemo === true || page.dataSource === "demo"
  };
}

export function medicalLockerErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError && error.statusCode === 401) return "Your session has expired. Sign in again to access Medical Locker.";
  if (error instanceof ApiClientError && error.statusCode === 404) return "The authenticated document metadata endpoint is not available.";
  if (error instanceof Error && error.message) return error.message;
  return "Medical Locker could not be loaded. Check your connection and retry.";
}
