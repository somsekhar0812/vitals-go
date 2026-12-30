import { describe, expect, it } from "vitest";
import { helpFaq, securityScope, ticketStatus, validateSupportDraft } from "./help-account.logic";

describe("help and account controls", () => {
  it("validates support messages before submission", () => {
    expect(validateSupportDraft({ subject: "Hi", message: "Help" })).toMatch(/subject/);
    expect(validateSupportDraft({ subject: "Account help", message: "   " })).toMatch(/message/);
    expect(validateSupportDraft({ subject: "Account help", message: "Please help" })).toBeNull();
  });

  it("explains a ticket status in plain words", () => {
    expect(ticketStatus("WAITING")).toBe("Answered");
    expect(ticketStatus("SOMETHING_NEW")).toBe("SOMETHING_NEW");
  });

  it("explains what signing out covers", () => {
    expect(securityScope).toContain("this current session");
    expect(helpFaq.length).toBeGreaterThan(0);
  });
});
