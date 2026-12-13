import { Injectable, Logger } from "@nestjs/common";
import {
  type NearbyFacility,
  type NearbyQuery,
  type ProviderDirectoryAdapter,
} from "./provider-directory.js";

/**
 * Eka Care / ABDM adapter (https://developer.eka.care).
 *
 * IMPORTANT (verified against Eka's live API docs, 2026-12): Eka's ABDM APIs do
 * NOT support location/city/pincode discovery, so they CANNOT back searchNearby:
 *   - HFR facility search is BY FACILITY ID ONLY:
 *     GET {host}/abdm/nhpr/v1/hfr/search/{hfrId}  (host: https://api.eka.care,
 *     sandbox https://api.dev.eka.care; header: Authorization: Bearer <JWT>).
 *     It returns name/type/address/pincode/latitude/longitude for a facility
 *     whose HFR ID you already know — useful for VERIFICATION/ENRICHMENT, not
 *     discovery.
 *   - Doctor list (GET {host}/cdr/v1/doctor/, header `auth`) returns only
 *     doctors onboarded to YOUR OWN business, not a nationwide directory.
 *   - Going live needs real onboarding: an HPR ID (Aadhaar OTP), facility
 *     registration + approval (HFR ID), Eka Bridge linkage, and Eka-issued
 *     credentials — not self-serve.
 *
 * Therefore nearby discovery stays on GooglePlacesAdapter. Keep this adapter
 * returning [] for searchNearby. Use Eka later for a DIFFERENT purpose — mark a
 * provider "ABDM-verified" by resolving its HFR ID, ABHA identity, and health-
 * record interoperability — behind its own service, not this discovery path.
 * Config (reserved): EKA_API_BASE_URL, EKA_CLIENT_ID, EKA_CLIENT_SECRET.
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
