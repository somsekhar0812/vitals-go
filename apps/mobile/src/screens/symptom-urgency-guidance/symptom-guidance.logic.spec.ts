import { describe, expect, it } from "vitest";
import { validateIntake } from "./symptom-guidance.logic";

describe("symptom intake validation", () => {
  it("requires a brief symptom summary or self-selected urgency", () => {
    expect(validateIntake("   ", null)).toMatch(/Add a brief/);
    expect(validateIntake("", "soon")).toBeNull();
  });

  it("limits free-text without attempting diagnosis", () => {
    expect(validateIntake("x".repeat(301), "routine")).toMatch(/under 300/);
  });
});
