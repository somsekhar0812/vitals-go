import type { PublicAppConfig } from "@vitalsgo/contracts";

export function documentMutationUnavailable(config: PublicAppConfig): string {
  if (!config.features.medicalDocumentStorage) return "Medical document storage is disabled. No document metadata or file was loaded.";
  return "The current API does not expose verified document metadata update, replacement, or deletion operations.";
}

export const deletionDisclosure = "Deletion retention and secure-erasure behavior are not provided by the service. No deletion request has been submitted.";
