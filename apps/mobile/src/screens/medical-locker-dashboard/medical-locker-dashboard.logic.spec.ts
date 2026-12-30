import { describe, expect, it } from "vitest";
import { categoryCounts, hasDemoDocuments } from "./medical-locker-dashboard.logic";

describe("medical locker dashboard metadata", () => {
  it("counts category metadata without needing document content", () => {
    expect(categoryCounts([{ id: "1", title: "Test", category: "prescription" }, { id: "2", title: "Test", category: "prescription" }, { id: "3", title: "Test", category: "lab-report" }])).toEqual({ prescription: 2, "lab-report": 1 });
  });

  it("marks fixtures only when the service identifies them as demo", () => {
    expect(hasDemoDocuments([{ id: "1", title: "Test", category: "other", source: "synthetic-demo" }])).toBe(true);
    expect(hasDemoDocuments([{ id: "1", title: "Test", category: "other" }])).toBe(false);
  });
});
