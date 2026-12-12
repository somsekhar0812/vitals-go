import { describe, expect, it } from "vitest";
import { bookingExceptionKind, exceptionMessage, exceptionTitle } from "./booking-exception-states.logic";

describe("booking exception states", () => {
  it("classifies conflicts and uncertain network outcomes", () => {
    expect(bookingExceptionKind({ statusCode: 409 })).toBe("unavailable-slot");
    expect(bookingExceptionKind(new TypeError("network"))).toBe("timeout");
    expect(bookingExceptionKind(new Error("service error"))).toBe("booking-failure");
  });

  it("keeps pending confirmation distinct from success", () => {
    expect(exceptionTitle("pending-confirmation")).toBe("Request pending");
    expect(exceptionMessage("pending-confirmation")).toContain("has not confirmed");
    expect(exceptionMessage("timeout")).toContain("check for it before trying again");
  });
});
