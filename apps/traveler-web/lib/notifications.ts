/**
 * Client-side notifications MOCK (prototype only).
 *
 * Seeded sample notifications + read state live in this browser's localStorage.
 * Nothing is delivered by a server; this mirrors the Medical Locker mock so the
 * bell badge and feed feel alive in a demo without a real notifications backend.
 */

export interface AppNotification {
  id: string;
  category: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  icon: string; // Icon name
  tone: "teal" | "peach" | "lilac";
}

export interface NotificationPrefs {
  appointments: boolean;
  locker: boolean;
  trips: boolean;
  product: boolean;
}

const NOTIF_KEY = "vitalsgo.demo.notifications";
const PREFS_KEY = "vitalsgo.demo.notif-prefs";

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
    // Ignore storage errors in the mock.
  }
}

function seed(): AppNotification[] {
  return [
    { id: "n1", category: "APPOINTMENTS", title: "Finish booking your visit", body: "Pick a time with a pilot hospital to see it tracked in My Journey.", time: "Just now", read: false, icon: "calendar", tone: "teal" },
    { id: "n2", category: "MEDICAL LOCKER", title: "Your records stay in your control", body: "Share a document with a provider for a limited time, and revoke anytime.", time: "Yesterday", read: false, icon: "lock", tone: "peach" },
    { id: "n3", category: "WELCOME", title: "Welcome to VitalsGo", body: "Browse hospitals and stays freely — sign in only when you book.", time: "2 days ago", read: true, icon: "heart", tone: "lilac" },
  ];
}

export function loadNotifications(): AppNotification[] {
  const existing = read<AppNotification[] | null>(NOTIF_KEY, null);
  if (existing && Array.isArray(existing)) return existing;
  const seeded = seed();
  write(NOTIF_KEY, seeded);
  return seeded;
}

export function saveNotifications(items: AppNotification[]): void {
  write(NOTIF_KEY, items);
}

export function markAllRead(items: AppNotification[]): AppNotification[] {
  return items.map((n) => (n.read ? n : { ...n, read: true }));
}

export function unreadCount(items: AppNotification[]): number {
  return items.filter((n) => !n.read).length;
}

const DEFAULT_PREFS: NotificationPrefs = { appointments: true, locker: true, trips: true, product: false };

export function loadPrefs(): NotificationPrefs {
  return { ...DEFAULT_PREFS, ...read<Partial<NotificationPrefs>>(PREFS_KEY, {}) };
}

export function savePrefs(prefs: NotificationPrefs): void {
  write(PREFS_KEY, prefs);
}
