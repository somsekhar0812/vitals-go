import { describe, expect, it } from "vitest";
import { directionsUrl, formatOperatingHours, formatProfileUpdatedAt, safeEmailAddress, safePhoneNumber } from "./hospital-clinic-details.logic";

describe("hospital details presentation", () => {
  it("only creates a call target from a valid listed phone number", () => {
    expect(safePhoneNumber("+91 (20) 1234-5678")).toBe("+912012345678");
    expect(safePhoneNumber("call us")).toBeNull();
    expect(safePhoneNumber(undefined)).toBeNull();
  });

  it("only creates an email action from a valid listed address", () => {
    expect(safeEmailAddress(" clinic@example.test ")).toBe("clinic@example.test");
    expect(safeEmailAddress("not-an-address")).toBeNull();
  });

  it("formats only supplied hours and valid update timestamps", () => {
    expect(formatOperatingHours({ monday: "09:00–17:00", tuesday: null })).toEqual(["Monday · 09:00–17:00"]);
    expect(formatOperatingHours("open always")).toEqual([]);
    expect(formatProfileUpdatedAt("not-a-date")).toBeNull();
    expect(formatProfileUpdatedAt("2026-10-29T10:00:00.000Z")).toContain("Facility profile last updated");
  });

  it("encodes the facility address as a map search query", () => {
    expect(directionsUrl("Main Road & Market", "Pune")).toContain("Main%20Road%20%26%20Market");
  });
});
