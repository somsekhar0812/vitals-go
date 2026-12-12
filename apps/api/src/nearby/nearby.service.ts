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
