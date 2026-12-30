import { describe, expect, it } from "vitest";
import { mapOffset, mapTiles, zoomToFit } from "@vitalsgo/api-client";
import { distanceText, onMap } from "./map-view-state";

const bengaluru = { lat: 12.9716, lng: 77.5946 };

describe("hospital map", () => {
  it("puts only places with a position on the map", () => {
    const hospital = { id: "1", name: "Sample", address: null, distanceMeters: 1, sourceLabel: "x", phone: null };
    expect(onMap([{ ...hospital, location: bengaluru }, { ...hospital, id: "2", location: null }])).toHaveLength(1);
    expect(distanceText(850)).toBe("850 m");
    expect(distanceText(2340)).toBe("2.3 km");
    expect(distanceText(null)).toBeNull();
  });

  it("covers the whole map with pictures around the middle", () => {
    const tiles = mapTiles(bengaluru, 13, 340, 300);
    expect(tiles.map((tile) => tile.url)).toContain("https://tile.openstreetmap.org/13/5861/3798.png");
    expect(Math.min(...tiles.map((tile) => tile.x))).toBeLessThanOrEqual(-170);
    expect(Math.max(...tiles.map((tile) => tile.x + 256))).toBeGreaterThanOrEqual(170);
  });

  it("places pins in the right direction and zooms out for far ones", () => {
    const north = { lat: 13.0, lng: 77.5946 };
    expect(mapOffset(bengaluru, bengaluru, 13)).toEqual({ x: 0, y: 0 });
    expect(mapOffset(north, bengaluru, 13).y).toBeLessThan(0);
    expect(zoomToFit(bengaluru, [north], 340, 300)).toBeLessThan(zoomToFit(bengaluru, [bengaluru], 340, 300));
  });
});
