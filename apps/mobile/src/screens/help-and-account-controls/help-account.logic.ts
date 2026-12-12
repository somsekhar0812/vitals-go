export type SupportDraft = { subject: string; message: string };

export function validateSupportDraft(draft: SupportDraft): string | null {
  const subject = draft.subject.trim();
  const message = draft.message.trim();
  if (subject.length < 3 || subject.length > 160) return "Enter a subject between 3 and 160 characters.";
  if (!message || message.length > 5000) return "Enter a message up to 5,000 characters.";
  return null;
}

export const helpFaq = [
  { question: "Where can I find appointment updates?", answer: "Open My Journey to review booking records returned for your account." },
  { question: "Can VitalsGo provide emergency assistance?", answer: "No. VitalsGo cannot dispatch emergency services. Contact local emergency services directly if you need urgent help." },
  { question: "Can I review or revoke record sharing here?", answer: "Traveler consent history and revocation are not available until the consent service is implemented." }
] as const;

export const consentHistoryUnavailable = "Traveler consent history is unavailable because the backend does not expose consent list or access-history routes. No events are shown.";
export const deletionUnavailable = "Account deletion requests are not implemented by the server. No deletion request has been submitted, and your account has not been deleted.";
export const securityScope = "Sign out revokes this current session through the server. Other-session management and password changes are not available in this app.";
