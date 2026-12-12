export type HealthCardSummary = { fullName: string | null; language: string | null };

export function summarizeHealthCardProfile(profile: { profile?: { fullName?: string | null; language?: string | null } | null }): HealthCardSummary {
  return {
    fullName: profile.profile?.fullName?.trim() || null,
    language: profile.profile?.language?.trim() || null
  };
}

export const healthCardPurpose = "Future intended use: present a secure, time-limited sharing credential to a participating care provider. This prototype does not grant access to records.";
export const qrPlaceholderLabel = "PROTOTYPE · NOT SCANNABLE";
