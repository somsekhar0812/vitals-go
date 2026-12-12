export type EmergencyContact = { name: string | null; phone: string | null };

export function emergencyContactAction(contact: EmergencyContact): { label: string; url: string } | null {
  const phone = contact.phone?.trim();
  if (!phone || !/^\+?[0-9().\s-]{5,32}$/.test(phone)) return null;
  const normalized = phone.replace(/[().\s-]/g, "");
  return { label: contact.name?.trim() ? `Call ${contact.name.trim()}` : "Call emergency contact", url: `tel:${normalized}` };
}

export const locationPermissionStatus = "Not requested";
export const emergencyNumberStatus = "No local emergency number is shown because a verified number source is not configured.";
