import { Injectable, Logger } from "@nestjs/common";
import { haversineMeters, type NearbyFacility, type NearbyQuery, type ProviderDirectoryAdapter } from "./provider-directory.js";

const DEFAULT_URL = "https://overpass-api.de/api/interpreter";
const CACHE_MS = 60 * 60 * 1000;
const MAX_CACHED = 200;

interface MapElement {
  type?: string;
  id?: number;
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string>;
}

/**
 * Real nearby hospitals from OpenStreetMap, which is free and needs no key. Used
 * only when Google Places is not set up. Volunteers maintain the listings, so
 * they are shown as unverified and cannot be booked.
 */
@Injectable()
export class OpenStreetMapAdapter implements ProviderDirectoryAdapter {
  readonly source = "open_street_map" as const;
  readonly sourceLabel = "OpenStreetMap contributors";
  private readonly logger = new Logger("OpenStreetMapAdapter");
  private readonly url = process.env.OVERPASS_URL || DEFAULT_URL;
  private readonly cache = new Map<string, { until: number; elements: MapElement[] }>();

  isConfigured(): boolean {
    return !process.env.GOOGLE_MAPS_API_KEY?.trim() && process.env.OVERPASS_URL !== "off";
  }

  async searchNearby(query: NearbyQuery): Promise<NearbyFacility[]> {
    const origin = { lat: query.lat, lng: query.lng };
    return (await this.elements(query))
      .map((element): NearbyFacility | null => {
        const lat = element.lat ?? element.center?.lat;
        const lng = element.lon ?? element.center?.lon;
        const tags = element.tags ?? {};
        const name = tags["name:en"] ?? tags.name;
        if (!name || typeof lat !== "number" || typeof lng !== "number") return null;
        const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
        return {
          id: `${this.source}:${element.type}/${element.id}`,
          name,
          address: tags["addr:full"] ?? ([street, tags["addr:suburb"], tags["addr:city"]].filter(Boolean).join(", ") || null),
          location: { lat, lng },
          distanceMeters: haversineMeters(origin, { lat, lng }),
          source: this.source,
          sourceLabel: this.sourceLabel,
          verified: false,
          bookable: false,
          rating: null,
          phone: tags.phone ?? tags["contact:phone"] ?? null,
        };
      })
      .filter((item): item is NearbyFacility => item !== null)
      .filter((item) => (item.distanceMeters ?? 0) <= query.radiusMeters);
  }

  /** Sends only a position rounded to about 1 km, never who is asking, and remembers the answer for an hour. */
  private async elements(query: NearbyQuery): Promise<MapElement[]> {
    const lat = query.lat.toFixed(2);
    const lng = query.lng.toFixed(2);
    const radius = Math.min(query.radiusMeters, 20_000) + 1_000;
    const key = `${lat},${lng},${radius}`;
    const saved = this.cache.get(key);
    if (saved && saved.until > Date.now()) return saved.elements;
    const around = `(around:${radius},${lat},${lng})`;
    let response: Response;
    try {
      response = await fetch(this.url, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "nearby-hospital-search/1.0" },
        body: new URLSearchParams({ data: `[out:json][timeout:15];nwr["amenity"="hospital"]["name"]${around};out center tags 300;` }),
        signal: AbortSignal.timeout(20_000),
      });
    } catch (error) {
      this.logger.error(`OpenStreetMap request failed (${error instanceof Error ? error.name : "unknown"}).`);
      throw new Error("The nearby hospital search could not be completed.");
    }
    if (!response.ok) {
      this.logger.error(`OpenStreetMap returned HTTP ${response.status}`);
      throw new Error("The nearby hospital search is temporarily unavailable.");
    }
    const body = (await response.json().catch(() => ({}))) as { elements?: MapElement[] };
    const elements = Array.isArray(body.elements) ? body.elements : [];
    if (this.cache.size >= MAX_CACHED) this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(key, { until: Date.now() + CACHE_MS, elements });
    return elements;
  }
}
