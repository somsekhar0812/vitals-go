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
  { question: "Can I review or revoke record sharing here?", answer: "Yes. Open “What you are sharing” below to see who can open your documents and to stop sharing." }
] as const;

const ticketStatuses: Record<string, string> = { OPEN: "Waiting for VitalsGo", IN_PROGRESS: "VitalsGo is working on it", WAITING: "Answered", RESOLVED: "Solved", CLOSED: "Closed" };
export const ticketStatus = (status: string) => ticketStatuses[status] ?? status;

export const securityScope = "Sign out revokes this current session through the server. To change your password, sign out and choose “Forgot password?”. That also signs out your other devices.";
