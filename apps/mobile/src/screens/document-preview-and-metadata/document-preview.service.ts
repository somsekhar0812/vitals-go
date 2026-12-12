import { apiBaseUrl } from "@/utils/api-base-url";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";
import type { PublicAppConfig } from "@vitalsgo/contracts";
import { validShortLivedGrant, type MedicalDocumentRecord } from "./document-preview.logic";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type DownloadGrant = { url: string; expiresAt: string };

async function getClient(signal: AbortSignal) {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Document access is unavailable because the API is not configured.");
  const publicApi = createApiClient({ baseUrl, fetch: (input, init) => fetch(input, { ...init, signal }) });
  const config: PublicAppConfig = await publicApi.config();
  if (!config.features.medicalDocumentStorage) throw new Error("Secure medical document storage is currently disabled.");
  const token = await SecureStore.getItemAsync("vitalsgo.accessToken");
  if (!token) throw new Error("Your session is missing. Sign in before accessing a private document.");
  return createApiClient({ baseUrl, getAccessToken: () => token, fetch: (input, init) => fetch(input, { ...init, signal }) });
}

export async function loadAuthorizedDocument(documentId: string, signal: AbortSignal): Promise<MedicalDocumentRecord> {
  if (!uuid.test(documentId)) throw new Error("This document link is invalid.");
  const api = await getClient(signal);
  const value = await api.medicalDocuments.get<unknown>(documentId);
  if (value === null || typeof value !== "object") throw new Error("Document metadata is unavailable.");
  const item = value as Record<string, unknown>;
  if (item.id !== documentId || typeof item.title !== "string" || typeof item.category !== "string" || typeof item.mimeType !== "string") {
    throw new Error("The document service returned incomplete metadata.");
  }
  return {
    id: item.id,
    title: item.title,
    category: item.category,
    mimeType: item.mimeType,
    sizeBytes: typeof item.sizeBytes === "number" ? item.sizeBytes : Number(item.sizeBytes),
    documentDate: typeof item.documentDate === "string" ? item.documentDate : null,
    notes: typeof item.notes === "string" && item.notes.trim() ? item.notes : null,
    providerName: typeof item.providerName === "string" && item.providerName.trim() ? item.providerName : null,
    source: typeof item.source === "string" ? item.source : undefined
  };
}

export async function requestAuthorizedPreview(documentId: string, signal: AbortSignal): Promise<string> {
  if (!uuid.test(documentId)) throw new Error("This document link is invalid.");
  const api = await getClient(signal);
  const grant = await api.medicalDocuments.requestDownloadUrl<DownloadGrant>(documentId);
  if (!grant || !validShortLivedGrant(grant.url, grant.expiresAt)) throw new Error("The service did not provide a valid short-lived preview authorization.");
  return grant.url;
}

export function documentPreviewError(error: unknown): string {
  if (error instanceof ApiClientError && error.statusCode === 401) return "Your session has expired. Sign in again to access this document.";
  if (error instanceof ApiClientError && error.statusCode === 403) return "You are not authorized to access this document.";
  if (error instanceof ApiClientError && error.statusCode === 404) return "This document was not found or is no longer available.";
  if (error instanceof Error && error.message) return error.message;
  return "Document details could not be loaded. Check your connection and retry.";
}
