import { describe, expect, it } from "vitest";
import { rescheduleProblem } from "./reschedule-flow.logic";

describe("moving an appointment", () => {
  it("is offered only for pending or confirmed appointments", () => {
    expect(rescheduleProblem({ status: "requested" })).toBeNull();
    expect(rescheduleProblem({ status: "Confirmed" })).toBeNull();
    expect(rescheduleProblem({ status: "cancelled" })).toMatch(/cancelled/);
    expect(rescheduleProblem({ status: "completed" })).toMatch(/no longer/);
  });
});
