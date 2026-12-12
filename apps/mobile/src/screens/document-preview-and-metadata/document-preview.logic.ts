export type MedicalDocumentRecord = {
  id: string;
  title: string;
  category: string;
  mimeType: string;
  sizeBytes: number;
  documentDate: string | null;
  notes: string | null;
  providerName: string | null;
  source?: string;
};

export function isPreviewSupported(mimeType: string): boolean {
  return ["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(mimeType.trim().toLowerCase());
}

export function validShortLivedGrant(url: string, expiresAt: string, now = Date.now()): boolean {
  try {
    const parsedUrl = new URL(url);
    const expiry = Date.parse(expiresAt);
    return parsedUrl.protocol === "https:" && Number.isFinite(expiry) && expiry > now && expiry - now <= 15 * 60 * 1000;
  } catch {
    return false;
  }
}

export function formatDocumentSize(sizeBytes: number): string {
  if (!Number.isFinite(sizeBytes) || sizeBytes < 0) return "Size unavailable";
  if (sizeBytes < 1024 * 1024) return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}
