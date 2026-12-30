/**
 * Swappable provider-directory adapters for "find care near me".
 *
 * Each external source (Google Places now; ABDM HFR / Eka Care later) implements
 * ProviderDirectoryAdapter behind this one typed contract, so clients never talk
 * to a vendor directly and vendor credentials stay server-side. Every result
 * carries provenance (source, verified, bookable) so the UI can be honest about
 * what a listing is.
 */

export type NearbySource = "google_places" | "open_street_map" | "eka_care" | "abdm_hfr";

export interface NearbyQuery {
  lat: number;
  lng: number;
  radiusMeters: number;
  limit: number;
}

export interface NearbyFacility {
  /** Adapter-scoped id, prefixed by source (e.g. "google_places:ChIJ…"). */
  id: string;
  name: string;
  address: string | null;
  location: { lat: number; lng: number } | null;
  distanceMeters: number | null;
  source: NearbySource;
  sourceLabel: string;
  /** Independently verified by VitalsGo? (external listings are not). */
  verified: boolean;
  /** Can a booking be completed in-app against this facility? */
  bookable: boolean;
  rating: number | null;
  phone: string | null;
}

export interface ProviderDirectoryAdapter {
  readonly source: NearbySource;
  readonly sourceLabel: string;
  /** True when the adapter has the credentials/config it needs to run. */
  isConfigured(): boolean;
  searchNearby(query: NearbyQuery): Promise<NearbyFacility[]>;
}

const EARTH_RADIUS_METERS = 6_371_000;

/** Great-circle distance between two lat/lng points, in metres. */
export function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h)));
}
