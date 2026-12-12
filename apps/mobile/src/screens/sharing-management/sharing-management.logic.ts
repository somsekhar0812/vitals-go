import type { PublicAppConfig } from "@vitalsgo/contracts";

export function sharingManagementUnavailable(config: PublicAppConfig): string {
  if (!config.features.medicalDocumentStorage) return "Sharing management is unavailable because medical document storage is disabled.";
  return "The backend does not provide traveler grant listing, access history, or server-side revocation endpoints.";
}

export const unavailableGrantMessage = "Status unavailable · this does not mean there are no grants.";
export const unavailableHistoryMessage = "No access history endpoint is available; no events are shown.";
