export function safePhoneNumber(phone: string | null | undefined): string | null {
  if (!phone || phone.length > 32 || !/^\+?[0-9 ()-]{7,32}$/.test(phone)) return null;
  return phone.replace(/[ ()-]/g, "");
}

export function safeEmailAddress(email: string | null | undefined): string | null {
  const value = email?.trim();
  return value && value.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value) ? value : null;
}

export function formatOperatingHours(value: unknown): string[] {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return [];
  return Object.entries(value)
    .filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].trim().length > 0)
    .map(([day, hours]) => `${day.charAt(0).toUpperCase()}${day.slice(1)} · ${hours.trim()}`);
}

export function formatProfileUpdatedAt(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : `Facility profile last updated ${date.toLocaleDateString()}.`;
}

export function directionsUrl(address: string, city: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${address}, ${city}`)}`;
}
