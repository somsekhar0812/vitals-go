import type { DoctorResult, HospitalResult, SearchResults } from "@/screens/healthcare-search/search-service";

export type ResultKind = "all" | "facilities" | "doctors";
export const resultKinds: { value: ResultKind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "facilities", label: "Facilities" },
  { value: "doctors", label: "Doctors" }
];

export function parseResultKind(value: string | string[] | undefined): ResultKind {
  const kind = Array.isArray(value) ? value[0] : value;
  return kind === "facilities" || kind === "doctors" ? kind : "all";
}

export function visibleSearchResults(results: SearchResults, kind: ResultKind, specialty: string | null) {
  const hospitals = kind === "doctors" ? [] : results.hospitals.filter((item: HospitalResult) => !specialty || item.specialties.includes(specialty));
  const doctors = kind === "facilities" ? [] : results.doctors.filter((item: DoctorResult) => !specialty || item.specialty?.name === specialty);
  return { hospitals, doctors };
}

export function specialtiesInResults(results: SearchResults): string[] {
  return [...new Set([
    ...results.hospitals.flatMap(({ specialties }) => specialties),
    ...results.doctors.map(({ specialty }) => specialty?.name).filter((name): name is string => Boolean(name))
  ])].sort((a, b) => a.localeCompare(b));
}
