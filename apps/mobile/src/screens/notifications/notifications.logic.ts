export type NotificationDelivery = { channel: string; status: string; attemptedAt: string | null; deliveredAt: string | null };
export type NotificationItem = { id: string; type: string; title: string; body: string; readAt: string | null; createdAt: string; deliveries?: NotificationDelivery[] };

export const notificationCategories = [
  { key: "appointments", title: "Booking updates and reminders", description: "Appointment requests, confirmations, and reminders." },
  { key: "journey", title: "Journey updates", description: "Updates related to your care journey." },
  { key: "account", title: "Account notices", description: "Important account and security messages." }
] as const;

export function deliverySummary(deliveries: NotificationDelivery[] | undefined): string {
  if (!deliveries?.length) return "Delivery status not provided";
  return deliveries.map(({ channel, status, deliveredAt }) => `${channel}: ${status}${deliveredAt ? ` · delivered ${new Date(deliveredAt).toLocaleString()}` : ""}`).join("\n");
}

export function notificationListError(statusCode: number | null): string {
  if (statusCode === 401) return "Your session has expired. Sign in again to load notifications.";
  if (statusCode === 404) return "Notification history is not available from the server yet. No records are being shown.";
  return "Notifications could not be loaded. Check your connection and retry.";
}

export const categoryPreferenceAvailability = "Category preferences cannot be loaded or saved because the server preference endpoints are not implemented.";
