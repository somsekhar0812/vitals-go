import { Injectable, Logger } from "@nestjs/common";
import {
  haversineMeters,
  type NearbyFacility,
  type NearbyQuery,
  type ProviderDirectoryAdapter,
} from "./provider-directory.js";

const SEARCH_NEARBY_URL = "https://places.googleapis.com/v1/places:searchNearby";
const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.rating",
  "places.nationalPhoneNumber",
].join(",");

interface GooglePlace {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  nationalPhoneNumber?: string;
}

/**
 * Real nearby hospitals from the Google Places "Nearby Search (New)" API.
 * These are third-party listings: shown as unverified and not bookable in-app.
 * The API key stays server-side (GOOGLE_MAPS_API_KEY) and is never sent to the
 * browser.
 */
@Injectable()
export class GooglePlacesAdapter implements ProviderDirectoryAdapter {
  readonly source = "google_places" as const;
  readonly sourceLabel = "Google Places";
  private readonly logger = new Logger("GooglePlacesAdapter");

  isConfigured(): boolean {
    return Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim());
  }

  async searchNearby(query: NearbyQuery): Promise<NearbyFacility[]> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
    if (!apiKey) return [];

    // Places caps radius at 50 km and maxResultCount at 20.
    const radius = Math.min(Math.max(query.radiusMeters, 1), 50_000);
    const maxResultCount = Math.min(Math.max(query.limit, 1), 20);

    let response: Response;
    try {
      response = await fetch(SEARCH_NEARBY_URL, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": FIELD_MASK,
        },
        body: JSON.stringify({
          includedTypes: ["hospital"],
          maxResultCount,
          locationRestriction: {
            circle: {
              center: { latitude: query.lat, longitude: query.lng },
              radius,
            },
          },
        }),
        signal: AbortSignal.timeout(8_000),
      });
    } catch (error) {
      this.logger.error(`Google Places request failed: ${error instanceof Error ? error.message : String(error)}`);
      throw new Error("The nearby hospital search could not be completed.");
    }

    if (!response.ok) {
      // Never surface the raw provider error (may echo the key/quota internals).
      this.logger.error(`Google Places returned HTTP ${response.status}`);
      throw new Error("The nearby hospital search is temporarily unavailable.");
    }

    const body = (await response.json().catch(() => ({}))) as { places?: GooglePlace[] };
    const origin = { lat: query.lat, lng: query.lng };
    return (body.places ?? [])
      .map((place): NearbyFacility | null => {
        const lat = place.location?.latitude;
        const lng = place.location?.longitude;
        const hasLocation = typeof lat === "number" && typeof lng === "number";
        const location = hasLocation ? { lat, lng } : null;
        if (!place.id || !place.displayName?.text) return null;
        return {
          id: `google_places:${place.id}`,
          name: place.displayName.text,
          address: place.formattedAddress ?? null,
          location,
          distanceMeters: location ? haversineMeters(origin, location) : null,
          source: this.source,
          sourceLabel: this.sourceLabel,
          verified: false,
          bookable: false,
          rating: typeof place.rating === "number" ? place.rating : null,
          phone: place.nationalPhoneNumber ?? null,
        };
      })
      .filter((item): item is NearbyFacility => item !== null);
  }
}
