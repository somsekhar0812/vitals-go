/**
 * Client-side Medical Locker MOCK.
 *
 * This is a prototype mock only. Files are NOT uploaded or stored on any server.
 * Only lightweight metadata (name, size, category, note) and local sharing
 * "grants" live in this browser's localStorage — never the file bytes, and
 * never a real medical record. Real record storage is deliberately out of
 * scope until a security/privacy owner signs off (see PRODUCT-DELIVERY-ROADMAP).
 */

export interface LockerDoc {
  id: string;
  name: string;
  category: string;
  sizeLabel: string;
  addedAt: string; // ISO
  note?: string;
  seeded?: boolean;
}

export interface LockerGrant {
  id: string;
  documentId: string;
  recipient: string;
  purpose: string;
  createdAt: string; // ISO
  expiresAt: string; // ISO
  revokedAt?: string; // ISO
}

export const LOCKER_CATEGORIES = [
  "Lab report",
  "Prescription",
  "Scan / imaging",
  "Discharge summary",
  "Insurance",
  "Other",
] as const;

const DOCS_KEY = "vitalsgo.demo.locker.docs";
const GRANTS_KEY = "vitalsgo.demo.locker.grants";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota/availability errors in the mock.
  }
}

function seedDocs(): LockerDoc[] {
  const now = Date.now();
  const day = 86_400_000;
  return [
    { id: "seed-1", name: "Blood test results.pdf", category: "Lab report", sizeLabel: "248 KB", addedAt: new Date(now - 6 * day).toISOString(), note: "Routine panel (sample).", seeded: true },
    { id: "seed-2", name: "Cardiology prescription.pdf", category: "Prescription", sizeLabel: "96 KB", addedAt: new Date(now - 2 * day).toISOString(), note: "Sample record.", seeded: true },
  ];
}

export function loadDocs(): LockerDoc[] {
  const existing = read<LockerDoc[] | null>(DOCS_KEY, null);
  if (existing && Array.isArray(existing)) return existing;
  const seeded = seedDocs();
  write(DOCS_KEY, seeded);
  return seeded;
}

export function saveDocs(docs: LockerDoc[]): void {
  write(DOCS_KEY, docs);
}

export function loadGrants(): LockerGrant[] {
  return read<LockerGrant[]>(GRANTS_KEY, []);
}

export function saveGrants(grants: LockerGrant[]): void {
  write(GRANTS_KEY, grants);
}

export function newId(): string {
  return `loc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const DURATIONS: Record<string, number> = {
  "24 hours": 86_400_000,
  "7 days": 7 * 86_400_000,
  "30 days": 30 * 86_400_000,
};

export function expiryFromDuration(duration: string, from = Date.now()): string {
  return new Date(from + (DURATIONS[duration] ?? DURATIONS["7 days"])).toISOString();
}

export function isGrantActive(grant: LockerGrant, now = Date.now()): boolean {
  return !grant.revokedAt && new Date(grant.expiresAt).getTime() > now;
}

export function grantStatusLabel(grant: LockerGrant, now = Date.now()): string {
  if (grant.revokedAt) return "Revoked";
  if (new Date(grant.expiresAt).getTime() <= now) return "Expired";
  return "Active";
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.valueOf())) return iso;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
}
