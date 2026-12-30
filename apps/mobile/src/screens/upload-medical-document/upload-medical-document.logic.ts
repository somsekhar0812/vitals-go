export const documentCategoryChoices = [
  { value: "lab-report", label: "Lab report" },
  { value: "prescription", label: "Prescription" },
  { value: "imaging", label: "Scan / imaging" },
  { value: "visit-summary", label: "Visit summary" },
  { value: "insurance", label: "Insurance" },
  { value: "other", label: "Other" },
] as const;

const MAX_BYTES = 10 * 1024 * 1024;

/** A quick check before sending. The server checks the file's real contents. */
export function fileProblem(file: { name: string; size?: number; mimeType?: string }): string | null {
  const allowed = file.mimeType ? ["application/pdf", "image/jpeg", "image/png"].includes(file.mimeType) : /\.(pdf|jpe?g|png)$/i.test(file.name);
  if (!allowed) return "Choose a PDF, JPG or PNG file.";
  if (file.size !== undefined && file.size > MAX_BYTES) return "The file must be 10 MB or smaller.";
  return null;
}
