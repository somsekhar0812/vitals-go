import { describe, expect, it } from "vitest";
import { completionRoute, notificationCategories, supportsOsNotifications } from "./notification-preferences";

describe("notification preferences screen", () => {
  it("requests OS notification permission only on supported native platforms", () => {
    expect(supportsOsNotifications("ios")).toBe(true);
    expect(supportsOsNotifications("android")).toBe(true);
    expect(supportsOsNotifications("web")).toBe(false);
  });

  it("describes notification categories and completes at the existing Home route", () => {
    expect(notificationCategories.map(({ title }) => title)).toEqual([
      "Appointment reminders",
      "Journey updates",
      "Important account notices"
    ]);
    expect(completionRoute).toBe("/(tabs)/home");
  });
});
