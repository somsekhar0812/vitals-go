import { Injectable, Logger } from "@nestjs/common";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import { haversineMeters, type NearbyFacility, type NearbyQuery, type ProviderDirectoryAdapter } from "./provider-directory.js";

const FILE = new URL("../../data/hospitals-openstreetmap.json.gz", import.meta.url);
const METERS_PER_DEGREE = 111_000;

type Row = [id: string, name: string, lat: number, lng: number, address: string | null, phone: string | null];

/**
 * Real hospitals in India from our own copy of OpenStreetMap, so it is free and
 * a traveler's position never leaves VitalsGo. Used only when Google Places is
 * not set up. Volunteers maintain the listings, so they are shown as unverified
 * and cannot be booked. Refresh the copy with "pnpm hospitals:update".
 */
@Injectable()
export class OpenStreetMapAdapter implements ProviderDirectoryAdapter {
  readonly source = "open_street_map" as const;
  readonly sourceLabel = "OpenStreetMap contributors";
  private readonly logger = new Logger("OpenStreetMapAdapter");
  private rows: Promise<Row[]> | null = null;

  isConfigured(): boolean {
    return !process.env.GOOGLE_MAPS_API_KEY?.trim();
  }

  async searchNearby({ lat, lng, radiusMeters, limit }: NearbyQuery): Promise<NearbyFacility[]> {
    const rows = await this.load();
    // A quick box check first, so the exact distance is worked out for few rows.
    const tall = radiusMeters / METERS_PER_DEGREE + 0.01;
    const wide = tall / Math.max(Math.cos((lat * Math.PI) / 180), 0.01);
    return rows
      .filter((row) => Math.abs(row[2] - lat) <= tall && Math.abs(row[3] - lng) <= wide)
      .map(([id, name, y, x, address, phone]): NearbyFacility & { distanceMeters: number } => ({
        id: `${this.source}:${id}`,
        name,
        address,
        location: { lat: y, lng: x },
        distanceMeters: haversineMeters({ lat, lng }, { lat: y, lng: x }),
        source: this.source,
        sourceLabel: this.sourceLabel,
        verified: false,
        bookable: false,
        rating: null,
        phone,
      }))
      .filter((item) => item.distanceMeters <= radiusMeters)
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, limit);
  }

  private load(): Promise<Row[]> {
    this.rows ??= readFile(FILE)
      .then((file) => promisify(gunzip)(file))
      .then((text) => (JSON.parse(text.toString("utf8")) as { rows: Row[] }).rows)
      .catch((error: unknown) => {
        this.rows = null;
        this.logger.error(`The hospital list could not be read (${error instanceof Error ? error.name : "unknown"}).`);
        throw new Error("The nearby hospital search is not available.");
      });
    return this.rows;
  }
}
