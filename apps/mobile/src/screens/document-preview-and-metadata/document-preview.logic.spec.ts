import { describe, expect, it } from "vitest";
import { formatDocumentSize, isPreviewSupported, validShortLivedGrant } from "./document-preview.logic";

describe("document preview safeguards", () => {
  it("allows only supported preview types", () => {
    expect(isPreviewSupported("application/pdf")).toBe(true);
    expect(isPreviewSupported("image/jpeg")).toBe(true);
    expect(isPreviewSupported("application/octet-stream")).toBe(false);
  });

  it("requires a secure short-lived server grant", () => {
    const now = Date.UTC(2026, 0, 1);
    expect(validShortLivedGrant("https://files.example.test/signed", new Date(now + 60_000).toISOString(), now)).toBe(true);
    expect(validShortLivedGrant("http://files.example.test/file", new Date(now + 60_000).toISOString(), now)).toBe(false);
    expect(validShortLivedGrant("https://files.example.test/file", new Date(now + 3_600_000).toISOString(), now)).toBe(false);
  });

  it("formats metadata size without exposing file content", () => {
    expect(formatDocumentSize(1024 * 1024)).toBe("1.0 MB");
  });
});
