import { Injectable, Logger } from "@nestjs/common";
import {
  type NearbyFacility,
  type NearbyQuery,
  type ProviderDirectoryAdapter,
} from "./provider-directory.js";

/**
 * Scaffold for Eka Care's ABDM-pre-certified directory
 * (https://developer.eka.care). Eka wraps ABDM HFR/HPR, so this is the intended
 * path to authoritative Indian facility/professional data.
 *
 * It stays inert until Eka credentials are configured:
 *   EKA_API_BASE_URL, EKA_CLIENT_ID, EKA_CLIENT_SECRET
 * Implement searchNearby() against Eka's facility search once an account and
 * API contract are in place; the exact endpoint, auth (client-credentials
 * token), and geo-query parameters must be taken from Eka's live docs.
 */
@Injectable()
export class EkaCareAdapter implements ProviderDirectoryAdapter {
  readonly source = "eka_care" as const;
  readonly sourceLabel = "Eka Care (ABDM)";
  private readonly logger = new Logger("EkaCareAdapter");

  isConfigured(): boolean {
    return Boolean(
      process.env.EKA_API_BASE_URL?.trim() &&
        process.env.EKA_CLIENT_ID?.trim() &&
        process.env.EKA_CLIENT_SECRET?.trim(),
    );
  }

  async searchNearby(_query: NearbyQuery): Promise<NearbyFacility[]> {
    // Not implemented until Eka credentials + API contract are available.
    // Returning an empty result keeps the aggregate endpoint working; wire the
    // real request here once onboarded.
    this.logger.warn("Eka Care adapter is configured but searchNearby is not implemented yet.");
    return [];
  }
}
