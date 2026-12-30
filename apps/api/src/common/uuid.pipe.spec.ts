import { describe, expect, it } from "vitest";
import { UuidFilterPipe, UuidParamPipe } from "./uuid.pipe.js";

const id = "10000000-0000-4000-8000-000000000001";

describe("ID validation", () => {
  it("returns not found for malformed route IDs", () => {
    const pipe = new UuidParamPipe();
    expect(pipe.transform(id)).toBe(id);
    expect(() => pipe.transform("not-a-uuid")).toThrow(expect.objectContaining({ status: 404 }));
  });

  it("ignores blank ID filters and rejects malformed or repeated ones", () => {
    const pipe = new UuidFilterPipe();
    expect(pipe.transform(id)).toBe(id);
    expect(pipe.transform(undefined)).toBeUndefined();
    expect(pipe.transform("")).toBeUndefined();
    for (const bad of ["bad", [id, id]]) {
      expect(() => pipe.transform(bad)).toThrow(expect.objectContaining({ status: 400 }));
    }
  });
});
