import type { PublicAppConfig } from "@vitalsgo/contracts";

export function uploadUnavailableReason(config: PublicAppConfig): string {
  if (!config.features.medicalDocumentStorage) return "Secure medical document storage is disabled for this service.";
  return "The service has not published accepted file types, size limits, or an authenticated upload authorization flow.";
}

export function uploadRulesLabel(config: PublicAppConfig): string {
  if (!config.features.medicalDocumentStorage) return "File type and size rules are not published because uploads are disabled.";
  return "Allowed file types and maximum size are not supplied by the service.";
}
