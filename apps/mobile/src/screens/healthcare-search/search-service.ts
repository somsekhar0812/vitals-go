import { apiBaseUrl } from "@/utils/api-base-url";
import { createApiClient } from "@vitalsgo/api-client";
import * as SecureStore from "@/utils/secure-storage";
import { sanitizeSearchQuery } from "./search-query";


const recentSearchesKey = "vitalsgo.recentHealthcareSearches";

export type SpecialtySuggestion = { id: string; name: string };
export type HospitalResult = {
  id: string;
  name: string;
  city: string;
  address: string;
  specialties: string[];
  source: string;
  isDemo?: boolean;
};
export type DoctorResult = {
  id: string;
  name: string;
  hospital: { id: string; name: string; city: string };
  specialty: { id: string; name: string } | null;
  source: string;
  isDemo?: boolean;
};
export type SearchResults = {
  hospitals: HospitalResult[];
  doctors: DoctorResult[];
  mode: "demo" | "production" | "unknown";
  fetchedAt: string;
};

function client(signal?: AbortSignal) {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Healthcare search is not configured. Try again later.");
  const fetcher: typeof fetch = (input, init) => fetch(input, { ...init, signal });
  return createApiClient({ baseUrl, fetch: fetcher });
}

export async function getSpecialtySuggestions(query: string, signal?: AbortSignal, limit = 8): Promise<SpecialtySuggestion[]> {
  const api = client(signal);
  const page = await api.specialties.list<SpecialtySuggestion>({ q: sanitizeSearchQuery(query), page: 1, limit });
  return page.items;
}

export async function searchHealthcare(query: string, signal?: AbortSignal, filters: { specialtyId?: string } = {}): Promise<SearchResults> {
  const q = sanitizeSearchQuery(query);
  if (!q) throw new Error("Enter a hospital, doctor, specialty, or service to search.");
  const api = client(signal);
  const [hospitals, doctors, config] = await Promise.all([
    api.hospitals.list<HospitalResult>({ q, specialtyId: filters.specialtyId, page: 1, limit: 30 }),
    api.doctors.list<DoctorResult>({ q, specialtyId: filters.specialtyId, page: 1, limit: 30 }),
    api.config().catch(() => null)
  ]);
  return {
    hospitals: hospitals.items,
    doctors: doctors.items,
    mode: config?.serviceMode === "production" ? "production" : config?.serviceMode === "demo" ? "demo" : "unknown",
    fetchedAt: new Date().toISOString()
  };
}

export async function getRecentSearches(): Promise<string[]> {
  const raw = await SecureStore.getItemAsync(recentSearchesKey);
  if (!raw) return [];
  const values: unknown = JSON.parse(raw);
  return Array.isArray(values)
    ? values.filter((value): value is string => typeof value === "string").map(sanitizeSearchQuery).filter(Boolean).slice(0, 5)
    : [];
}

export async function rememberSearch(query: string): Promise<void> {
  const value = sanitizeSearchQuery(query);
  if (!value) return;
  const recent = await getRecentSearches().catch(() => []);
  await SecureStore.setItemAsync(recentSearchesKey, JSON.stringify([value, ...recent.filter((item) => item.toLowerCase() !== value.toLowerCase())].slice(0, 5)));
}

export function formatFreshness(fetchedAt: string): string {
  return `Retrieved from VitalsGo API at ${new Date(fetchedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}. Record freshness is not provided.`;
}
