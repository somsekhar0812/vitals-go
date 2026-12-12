import { describe, expect, it } from "vitest";
import { selectedFacility } from "./map-view-state";

const facilities = [{ id: "facility-1", name: "Sample Clinic", city: "Pune", address: "Main Road", specialties: ["Cardiology"], source: "postgresql" }];

describe("map view facility preview", () => {
  it("shows only a selected facility that exists in the current results", () => {
    expect(selectedFacility(facilities, "facility-1")?.name).toBe("Sample Clinic");
    expect(selectedFacility(facilities, "stale-id")).toBeNull();
    expect(selectedFacility(facilities, null)).toBeNull();
  });
});
