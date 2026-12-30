import type { MapPoint } from "@vitalsgo/api-client";

export type NearbyHospital = {
  id: string;
  name: string;
  address: string | null;
  location: MapPoint | null;
  distanceMeters: number | null;
  sourceLabel: string;
  phone: string | null;
};

export function onMap(items: NearbyHospital[]) {
  return items.flatMap(({ id, name, location }) => (location ? [{ id, name, location }] : []));
}

export function distanceText(meters: number | null): string | null {
  if (meters === null) return null;
  return meters < 1000 ? `${meters} m` : `${(meters / 1000).toFixed(1)} km`;
}
