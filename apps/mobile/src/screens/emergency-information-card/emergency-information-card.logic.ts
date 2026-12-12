import type { Profile } from "@vitalsgo/contracts";

export type CardFields = { name: boolean; emergencyContact: boolean };
export type CardPreview = { name: string | null; contactName: string | null; contactPhone: string | null };

export function buildEmergencyCardPreview(profile: Profile, fields: CardFields): CardPreview {
  return {
    name: fields.name ? profile.profile?.fullName?.trim() || null : null,
    contactName: fields.emergencyContact ? profile.profile?.emergencyContactName?.trim() || null : null,
    contactPhone: fields.emergencyContact ? profile.profile?.emergencyContactPhone?.trim() || null : null
  };
}

export function hasCardContent(preview: CardPreview): boolean {
  return Boolean(preview.name || preview.contactName || preview.contactPhone);
}

export const privacyDisclosure = "Only you can see this on-screen preview. This selection is not saved as a card or shared with anyone; backend card storage and sharing controls are not available.";
