import type { HospitalResult } from "@/screens/healthcare-search/search-service";

export function selectedFacility(facilities: HospitalResult[], id: string | null): HospitalResult | null {
  return facilities.find((facility) => facility.id === id) ?? null;
}
