import { describe, expect, it } from "vitest";
import { resolveApiBaseUrl } from "./api-base-url.logic";

describe("API base URL", () => {
  it("uses the Expo host for a native localhost API URL", () => {
    expect(resolveApiBaseUrl("http://localhost:3001", "192.168.1.8:8081", false)).toBe("http://192.168.1.8:3001");
  });

  it("keeps localhost for web and preserves configured remote URLs", () => {
    expect(resolveApiBaseUrl("http://localhost:3001", "192.168.1.8:8081", true)).toBe("http://localhost:3001");
    expect(resolveApiBaseUrl("https://api.example.test", "192.168.1.8:8081", false)).toBe("https://api.example.test");
    expect(resolveApiBaseUrl(undefined, undefined, false)).toBeUndefined();
  });
});
