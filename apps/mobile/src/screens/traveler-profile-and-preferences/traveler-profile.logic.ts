import type { Profile } from "@vitalsgo/contracts";
import { isLanguageCode, type LanguageCode } from "../language-selection/language-preference";

export type AccessibilityPreferences = { largeText: boolean; highContrast: boolean; screenReaderSupport: boolean };
export type TravelerProfileDraft = { fullName: string; language: LanguageCode; emergencyContactName: string; emergencyContactPhone: string; accessibility: AccessibilityPreferences };

export const defaultAccessibility: AccessibilityPreferences = { largeText: false, highContrast: false, screenReaderSupport: false };

export function profileDraft(profile: Profile): TravelerProfileDraft {
  const preferences = profile.profile?.accessibilityPreferences;
  const language = profile.profile?.language ?? null;
  return {
    fullName: profile.profile?.fullName ?? "",
    language: isLanguageCode(language) ? language : "en",
    emergencyContactName: profile.profile?.emergencyContactName ?? "",
    emergencyContactPhone: profile.profile?.emergencyContactPhone ?? "",
    accessibility: {
      largeText: preferences?.largeText === true,
      highContrast: preferences?.highContrast === true,
      screenReaderSupport: preferences?.screenReaderSupport === true
    }
  };
}

export function validateProfileDraft(draft: TravelerProfileDraft): string | null {
  if (draft.fullName.trim().length < 2 || draft.fullName.trim().length > 120) return "Enter a name between 2 and 120 characters.";
  if (draft.emergencyContactName.trim().length > 120) return "Emergency contact name must be 120 characters or fewer.";
  const phone = draft.emergencyContactPhone.trim();
  if (phone && (phone.length > 32 || !/^\+?[0-9().\s-]{8,32}$/.test(phone))) return "Enter a valid emergency contact phone number or leave it blank.";
  return null;
}

export const notificationPreferenceNotice = "Notification category preferences cannot be saved by the current API. Device permission can still be managed separately.";
export const privacyPreferenceNotice = "This screen changes no visibility setting. Profile visibility controls are not provided by the current API, and these edits do not enable sharing.";
