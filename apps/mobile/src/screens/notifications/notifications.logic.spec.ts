import { describe, expect, it } from "vitest";
import { categoryPreferenceAvailability, deliverySummary, notificationCategories, notificationListError, type NotificationDelivery } from "./notifications.logic";

describe("notifications screen states", () => {
  it("does not infer delivery when the record has no delivery events", () => {
    expect(deliverySummary(undefined)).toBe("Delivery status not provided");
    expect(deliverySummary([])).toBe("Delivery status not provided");
    const delivery: NotificationDelivery = { channel: "push", status: "sent", attemptedAt: null, deliveredAt: null };
    expect(deliverySummary([delivery])).toBe("push: sent");
  });

  it("surfaces missing server functionality and categories without mock records", () => {
    expect(notificationListError(404)).toContain("No records are being shown");
    expect(notificationListError(401)).toContain("session has expired");
    expect(notificationCategories).toHaveLength(3);
    expect(categoryPreferenceAvailability).toContain("not implemented");
  });
});
