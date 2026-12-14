import { Injectable, Logger } from "@nestjs/common";
import { EkaCareAdapter } from "./eka-care.adapter.js";
import { GooglePlacesAdapter } from "./google-places.adapter.js";
import {
  type NearbyFacility,
  type NearbyQuery,
  type ProviderDirectoryAdapter,
} from "./provider-directory.js";

@Injectable()
export class NearbyService {
  private readonly logger = new Logger("NearbyService");
  private readonly adapters: ProviderDirectoryAdapter[];

  constructor(google: GooglePlacesAdapter, eka: EkaCareAdapter) {
    this.adapters = [google, eka];
  }

  /**
   * Proxies a Google Static Map so the API key stays server-side. Returns the
   * PNG bytes, or null when not configured / on failure (caller degrades to the
   * list-only view). Requires the "Maps Static API" enabled on the key.
   */
  async staticMap(
    center: { lat: number; lng: number },
    markers: { lat: number; lng: number }[],
  ): Promise<Buffer | null> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
    if (!apiKey) return null;
    const url = new URL("https://maps.googleapis.com/maps/api/staticmap");
    url.searchParams.set("size", "640x300");
    url.searchParams.set("scale", "2");
    url.searchParams.set("center", `${center.lat},${center.lng}`);
    url.searchParams.set("zoom", "13");
    url.searchParams.set("key", apiKey);
    // Blue dot for the traveler's location.
    url.searchParams.append("markers", `color:0x4285F4|${center.lat},${center.lng}`);
    if (markers.length > 0) {
      const pins = markers.slice(0, 20).map((m) => `${m.lat},${m.lng}`).join("|");
      url.searchParams.append("markers", `color:0x0b6b65|${pins}`);
    }
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) {
        this.logger.error(`Static map returned HTTP ${response.status}`);
        return null;
      }
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      this.logger.error(`Static map request failed: ${error instanceof Error ? error.message : String(error)}`);
      return null;
    }
  }

  configuredSources(): { source: string; label: string }[] {
    return this.adapters
      .filter((adapter) => adapter.isConfigured())
      .map((adapter) => ({ source: adapter.source, label: adapter.sourceLabel }));
  }

  async searchNearby(query: NearbyQuery) {
    const active = this.adapters.filter((adapter) => adapter.isConfigured());
    if (active.length === 0) {
      return {
        items: [],
        sources: [],
        configured: false,
        message:
          "No nearby-provider source is configured. Set GOOGLE_MAPS_API_KEY (and/or Eka Care credentials) on the API.",
      };
    }

    const settled = await Promise.allSettled(
      active.map((adapter) => adapter.searchNearby(query)),
    );
    const items: NearbyFacility[] = [];
    const failed: string[] = [];
    settled.forEach((result, index) => {
      if (result.status === "fulfilled") {
        items.push(...result.value);
      } else {
        failed.push(active[index].source);
        this.logger.error(`Adapter ${active[index].source} failed: ${String(result.reason)}`);
      }
    });

    items.sort((a, b) => {
      if (a.distanceMeters === null) return 1;
      if (b.distanceMeters === null) return -1;
      return a.distanceMeters - b.distanceMeters;
    });

    return {
      items: items.slice(0, query.limit),
      sources: active.map((adapter) => ({ source: adapter.source, label: adapter.sourceLabel })),
      failedSources: failed,
      configured: true,
      note: "Third-party listings are not independently verified by VitalsGo and are not bookable in-app.",
    };
  }
}
