export type CardField = "emergencyContact" | "dateOfBirth" | "language";
export type CardStatus = { active: boolean; viewCount: number; lastViewedAt: string | null; expiresAt: string | null };

export const cardChoices: readonly { key: CardField; label: string }[] = [
  { key: "emergencyContact", label: "Emergency contact" },
  { key: "dateOfBirth", label: "Date of birth" },
  { key: "language", label: "Preferred language" },
];

export function openedText({ viewCount, lastViewedAt }: CardStatus): string {
  if (viewCount === 0) return "Not opened yet.";
  return `Opened ${viewCount} ${viewCount === 1 ? "time" : "times"}${lastViewedAt ? `, last at ${new Date(lastViewedAt).toLocaleTimeString()}` : ""}.`;
}
