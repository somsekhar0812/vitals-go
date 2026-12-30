export type NotificationItem = { id: string; type: string; title: string; body: string; readAt: string | null; createdAt: string };
export type Preferences = { appointmentEmails: boolean; phoneNotifications: boolean };

export const preferenceRows: readonly { key: keyof Preferences; title: string; description: string }[] = [
  { key: "phoneNotifications", title: "Phone notifications", description: "When a hospital answers or support replies." },
  { key: "appointmentEmails", title: "Appointment emails", description: "Sent to your confirmed email address." },
];

/** Where to go for the details behind a notification. */
export function notificationTarget(type: string) {
  if (type === "appointment") return { label: "Open My Journey", route: "/(tabs)/bookings" } as const;
  if (type === "support") return { label: "Open Help", route: "/help-account-controls" } as const;
  return null;
}
