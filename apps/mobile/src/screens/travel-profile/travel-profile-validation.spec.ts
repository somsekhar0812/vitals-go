import { describe, expect, it } from "vitest";
import { validateTravelPlan } from "./travel-profile-validation";
import type { TravelPlan } from "./travel-profile-service";

const validPlan: TravelPlan = {
  currentCity: "Pune",
  destination: "Chennai",
  departureDate: "2026-11-02",
  returnDate: "2026-11-06",
  accommodation: ""
};
const today = new Date("2026-10-28T12:00:00.000Z");

describe("validateTravelPlan", () => {
  it("accepts a valid future trip with accommodation omitted", () => {
    expect(validateTravelPlan(validPlan, today)).toBeNull();
  });

  it("rejects impossible calendar dates", () => {
    expect(validateTravelPlan({ ...validPlan, departureDate: "2026-02-30" }, today)).toMatch(/YYYY-MM-DD/);
  });

  it("requires return after departure", () => {
    expect(validateTravelPlan({ ...validPlan, returnDate: validPlan.departureDate }, today)).toMatch(/after departure/);
  });

  it("rejects past departure dates", () => {
    expect(validateTravelPlan({ ...validPlan, departureDate: "2026-10-27" }, today)).toMatch(/past/);
  });

  it("requires current city and destination", () => {
    expect(validateTravelPlan({ ...validPlan, currentCity: "  " }, today)).toMatch(/city and destination/);
  });
});
