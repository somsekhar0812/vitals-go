export const notificationCategories = [
  { title: "Appointment reminders", description: "Helpful reminders about upcoming care visits." },
  { title: "Journey updates", description: "Updates related to plans you choose to manage in VitalsGo." },
  { title: "Important account notices", description: "Messages about your account and app activity." }
] as const;

export function supportsOsNotifications(platform: string): boolean {
  return platform === "ios" || platform === "android";
}

export const completionRoute = "/(tabs)/home" as const;
