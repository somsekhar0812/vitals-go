import { describe, expect, it } from "vitest";
import { parseResultKind, specialtiesInResults, visibleSearchResults } from "./result-filter";
import type { SearchResults } from "@/screens/healthcare-search/search-service";

const data: SearchResults = {
  mode: "demo",
  fetchedAt: "2026-10-28T12:00:00Z",
  hospitals: [{ id: "h1", name: "Care Center", city: "Pune", address: "Pune", specialties: ["Cardiology"], source: "postgresql" }],
  doctors: [{ id: "d1", name: "Dr Example", hospital: { id: "h1", name: "Care Center", city: "Pune" }, specialty: { id: "s1", name: "Cardiology" }, source: "postgresql" }]
};

describe("search result filters", () => {
  it("filters result kinds and specialties", () => {
    expect(visibleSearchResults(data, "facilities", null).doctors).toHaveLength(0);
    expect(visibleSearchResults(data, "doctors", null).hospitals).toHaveLength(0);
    expect(visibleSearchResults(data, "all", "Other").hospitals).toHaveLength(0);
    expect(specialtiesInResults(data)).toEqual(["Cardiology"]);
    expect(parseResultKind("doctors")).toBe("doctors");
    expect(parseResultKind("services")).toBe("all");
  });
});
