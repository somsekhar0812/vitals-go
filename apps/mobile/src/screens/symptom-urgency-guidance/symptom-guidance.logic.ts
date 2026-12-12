export const MAX_SYMPTOM_LENGTH = 300;

export type UrgencyLevel = "routine" | "soon" | "urgent";

export function validateIntake(symptoms: string, urgency: UrgencyLevel | null): string | null {
  if (!symptoms.trim() && !urgency) return "Add a brief symptom summary or choose how soon you feel you need care.";
  if (symptoms.trim().length > MAX_SYMPTOM_LENGTH) return `Keep the summary under ${MAX_SYMPTOM_LENGTH} characters.`;
  return null;
}
