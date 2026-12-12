import type { PublicAppConfig } from "@vitalsgo/contracts";

export function sharingUnavailableMessage(config: PublicAppConfig): string {
  if (!config.features.medicalDocumentStorage) return "Medical document storage is disabled, so there are no authorized records available to select.";
  return "The current backend does not provide patient consent grants, recipient authentication, or sharing audit controls.";
}

export const noShareSummary = "No records or fields selected · no recipient verified · no purpose or expiry set · nothing has been shared.";
