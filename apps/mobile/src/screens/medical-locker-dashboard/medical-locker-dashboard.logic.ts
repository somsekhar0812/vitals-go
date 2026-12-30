export type MedicalDocumentMetadata = { id: string; title: string; category: string; source?: string };

export const documentCategories = [
  { id: "prescription", label: "Prescriptions" },
  { id: "lab-report", label: "Lab reports" },
  { id: "imaging", label: "Imaging" },
  { id: "visit-summary", label: "Visit summaries" },
  { id: "insurance", label: "Insurance" },
  { id: "other", label: "Other records" }
] as const;

export function categoryCounts(items: MedicalDocumentMetadata[]): Record<string, number> {
  return items.reduce<Record<string, number>>((counts, item) => {
    const category = item.category.trim().toLowerCase() || "other";
    counts[category] = (counts[category] ?? 0) + 1;
    return counts;
  }, {});
}

export function hasDemoDocuments(items: MedicalDocumentMetadata[], source?: string): boolean {
  return source === "demo" || items.some((item) => item.source === "synthetic-demo");
}
