import { NextRequest, NextResponse } from "next/server";
import type { NearbyProvider } from "@/lib/nearby-providers";

const SEARCH_RADIUS_KM = 7.5;
const MILES_PER_KILOMETER = 0.621371;
const MAX_RESULTS = 25;

type Coordinates = { latitude: number; longitude: number };
type UpstreamAddress = {
  firstLine?: unknown;
  secondLine?: unknown;
  city?: unknown;
  state?: unknown;
  countryCode?: unknown;
  coords?: unknown;
};
type UpstreamProvider = {
  id?: unknown;
  npi?: unknown;
  name?: unknown;
  phone?: unknown;
  fax?: unknown;
  credentials?: unknown;
  specialties?: unknown;
  address?: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}

function parseCoordinates(value: unknown): Coordinates | null {
  if (!Array.isArray(value) || value.length < 2) return null;
  const longitude = Number(value[0]);
  const latitude = Number(value[1]);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return { latitude, longitude };
}

function distanceKm(origin: Coordinates, destination: Coordinates): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latitudeDelta = radians(destination.latitude - origin.latitude);
  const longitudeDelta = radians(destination.longitude - origin.longitude);
  const a = Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(origin.latitude)) * Math.cos(radians(destination.latitude)) *
    Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeProviders(
  payload: unknown,
  collection: "organizations" | "doctors",
  type: NearbyProvider["type"],
  origin: Coordinates,
): NearbyProvider[] {
  if (!isRecord(payload) || !Array.isArray(payload[collection])) {
    throw new Error(`DoctorsAPI returned an invalid ${collection} response.`);
  }

  return (payload[collection] as UpstreamProvider[]).flatMap(provider => {
    if (!isRecord(provider) || !isRecord(provider.address)) return [];
    const address = provider.address as UpstreamAddress;
    if (text(address.countryCode).toUpperCase() !== "IN") return [];
    const coordinates = parseCoordinates(address.coords);
    const id = text(provider.id);
    const name = text(provider.name);
    if (!coordinates || !id || !name) return [];

    const distance = distanceKm(origin, coordinates);
    if (distance > SEARCH_RADIUS_KM) return [];

    const specialties = Array.isArray(provider.specialties)
      ? provider.specialties.map(text).filter(Boolean)
      : [];
    const street = [text(address.firstLine), text(address.secondLine)].filter(Boolean).join(", ");

    return [{
      id,
      name,
      type,
      address: street,
      city: text(address.city),
      state: text(address.state),
      phone: text(provider.phone),
      fax: text(provider.fax),
      npi: text(provider.npi),
      credentials: text(provider.credentials),
      specialties,
      distanceKm: Math.round(distance * 10) / 10,
    }];
  });
}

function queryCoordinates(request: NextRequest): Coordinates | null {
  const rawLatitude = request.nextUrl.searchParams.get("latitude");
  const rawLongitude = request.nextUrl.searchParams.get("longitude");
  if (!rawLatitude?.trim() || !rawLongitude?.trim()) return null;
  const latitude = Number(rawLatitude);
  const longitude = Number(rawLongitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180) return null;
  return { latitude, longitude };
}

export async function GET(request: NextRequest) {
  const origin = queryCoordinates(request);
  if (!origin) {
    return NextResponse.json({ message: "A valid latitude and longitude are required." }, { status: 400 });
  }

  const apiKey = process.env.DOCTORS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ message: "Nearby provider search is not configured on this server." }, { status: 503 });
  }

  const searchRadiusMiles = Math.ceil(SEARCH_RADIUS_KM * MILES_PER_KILOMETER);
  const makeUrl = (resource: "organizations" | "doctors") => {
    const url = new URL(`https://doctorsapi.com/api/${resource}`);
    url.searchParams.set("latitude", String(origin.latitude));
    url.searchParams.set("longitude", String(origin.longitude));
    url.searchParams.set("radius", String(searchRadiusMiles));
    url.searchParams.set("page", "1");
    url.searchParams.set("limit", String(MAX_RESULTS));
    return url;
  };

  const resources = ["organizations", "doctors"] as const;
  const settledResponses = await Promise.allSettled(
    resources.map(resource =>
      fetch(makeUrl(resource), {
          headers: { "api-key": apiKey, accept: "application/json" },
          cache: "no-store",
          signal: AbortSignal.timeout(10_000),
      }),
    ),
  );

  const normalized: Record<"organizations" | "doctors", NearbyProvider[]> = {
    organizations: [],
    doctors: [],
  };
  const warnings: string[] = [];

  for (const [index, result] of settledResponses.entries()) {
    const resource = resources[index];
    if (result.status === "rejected") {
      warnings.push(`DoctorsAPI ${resource} search could not be reached.`);
      continue;
    }
    if (!result.value.ok) {
      warnings.push(`DoctorsAPI ${resource} search is unavailable (HTTP ${result.value.status}).`);
      continue;
    }
    try {
      const payload: unknown = await result.value.json();
      normalized[resource] = normalizeProviders(
        payload,
        resource,
        resource === "organizations" ? "hospital" : "doctor",
        origin,
      );
    } catch (error) {
      warnings.push(error instanceof Error
        ? error.message
        : `DoctorsAPI ${resource} response could not be read.`);
    }
  }

  if (warnings.length === resources.length) {
    return NextResponse.json({
      message: `Nearby search is unavailable. ${warnings.join(" ")}`,
    }, { status: 502 });
  }

  return NextResponse.json({
    hospitals: normalized.organizations,
    doctors: normalized.doctors,
    radiusKm: SEARCH_RADIUS_KM,
    warnings,
  });
}
