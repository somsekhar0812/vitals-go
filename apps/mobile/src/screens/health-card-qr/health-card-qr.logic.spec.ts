import { expect, it } from "vitest";
import { cardChoices, openedText } from "./health-card-qr.logic";

const status = { active: true, viewCount: 0, lastViewedAt: null, expiresAt: null };

it("says whether someone opened the card", () => {
  expect(openedText(status)).toBe("Not opened yet.");
  expect(openedText({ ...status, viewCount: 1 })).toBe("Opened 1 time.");
  expect(openedText({ ...status, viewCount: 2, lastViewedAt: "2026-12-30T10:00:00Z" })).toMatch(/^Opened 2 times, last at /);
});

it("never offers medical details", () => {
  expect(cardChoices.map(({ key }) => key)).toEqual(["emergencyContact", "dateOfBirth", "language"]);
});
