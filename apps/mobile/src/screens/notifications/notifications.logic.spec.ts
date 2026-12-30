import { expect, it } from "vitest";
import { notificationTarget, preferenceRows } from "./notifications.logic";

it("opens the right place for each notification", () => {
  expect(notificationTarget("appointment")?.route).toBe("/(tabs)/bookings");
  expect(notificationTarget("support")?.route).toBe("/help-account-controls");
  expect(notificationTarget("general")).toBeNull();
});

it("offers only the choices the server saves", () => {
  expect(preferenceRows.map(({ key }) => key)).toEqual(["phoneNotifications", "appointmentEmails"]);
});
