import { describe, expect, it } from "vitest";
import { consentHistoryUnavailable, deletionUnavailable, helpFaq, securityScope, validateSupportDraft } from "./help-account.logic";

describe("help and account controls", () => {
  it("validates support messages before submission", () => {
    expect(validateSupportDraft({ subject: "Hi", message: "Help" })).toMatch(/subject/);
    expect(validateSupportDraft({ subject: "Account help", message: "   " })).toMatch(/message/);
    expect(validateSupportDraft({ subject: "Account help", message: "Please help" })).toBeNull();
  });

  it("does not claim unavailable consent or deletion actions succeeded", () => {
    expect(consentHistoryUnavailable).toContain("No events are shown");
    expect(deletionUnavailable).toContain("No deletion request has been submitted");
    expect(securityScope).toContain("this current session");
    expect(helpFaq.length).toBeGreaterThan(0);
  });
});
