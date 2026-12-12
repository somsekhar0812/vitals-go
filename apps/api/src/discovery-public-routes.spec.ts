import { describe, expect, it } from "vitest";
import { IS_PUBLIC_ROUTE } from "./auth/public.decorator.js";
import { AccommodationsController } from "./accommodations/accommodations.controller.js";
import { DoctorsController } from "./doctors/doctors.controller.js";
import { HospitalsController } from "./hospitals/hospitals.controller.js";

describe("public discovery routes", () => {
  it("allows browsing provider and property listings before sign-in", () => {
    for (const controller of [DoctorsController, HospitalsController, AccommodationsController]) {
      expect(Reflect.getMetadata(IS_PUBLIC_ROUTE, controller)).toBe(true);
    }
  });
});
