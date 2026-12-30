import { describe, expect, it } from "vitest";
import { fileProblem } from "./upload-medical-document.logic";

describe("choosing a medical file", () => {
  it("accepts supported files, using the name when the type is unknown", () => {
    expect(fileProblem({ name: "report", mimeType: "application/pdf", size: 10 })).toBeNull();
    expect(fileProblem({ name: "Scan.JPG" })).toBeNull();
  });

  it("explains unsupported and oversized files", () => {
    expect(fileProblem({ name: "report.pdf", mimeType: "text/html" })).toMatch(/PDF, JPG or PNG/);
    expect(fileProblem({ name: "notes.docx" })).toMatch(/PDF, JPG or PNG/);
    expect(fileProblem({ name: "big.pdf", size: 10 * 1024 * 1024 + 1 })).toMatch(/10 MB/);
  });
});
