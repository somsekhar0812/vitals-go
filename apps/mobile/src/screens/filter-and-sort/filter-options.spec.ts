import { describe, expect, it } from "vitest";
import { filterRouteParams, parseFilterValue } from "./filter-options";

describe("filter sheet route state", () => {
  it("reads route values safely and preserves the applied selection", () => {
    expect(parseFilterValue([" cardiology ", "other"])).toBe("cardiology");
    expect(parseFilterValue(undefined)).toBe("");
    expect(filterRouteParams("doctor", "all", { specialtyId: "s1", specialtyName: "Cardiology" }).params)
      .toEqual({ q: "doctor", kind: "all", specialtyId: "s1", specialtyName: "Cardiology" });
  });
});
