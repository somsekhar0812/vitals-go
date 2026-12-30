import { describe, expect, it } from "vitest";
import { accountErrorMessage, needsCode, validateAccountInput } from "./account-access-validation";

describe("account access validation", () => {
  it("requires a name for registration but not sign in", () => {
    expect(validateAccountInput("register", "A", "a@example.com", "long-password-123")).toContain("name");
    expect(validateAccountInput("signin", "", "a@example.com", "long-password-123")).toBeNull();
  });

  it("validates email and the server password length rules", () => {
    expect(validateAccountInput("signin", "", "invalid", "long-password-123")).toContain("email");
    expect(validateAccountInput("signin", "", "a@example.com", "short")).toContain("12");
    expect(validateAccountInput("register", "Traveler", "a@example.com", "long-password-123")).toBeNull();
  });

  it("asks for a code only when the server wants one", () => {
    const error = { statusCode: 401, code: "TWO_FACTOR_REQUIRED", message: "Enter the 6-digit code" };
    expect(needsCode(error)).toBe(true);
    expect(accountErrorMessage(error)).toBe("Enter the 6-digit code");
    expect(needsCode({ statusCode: 401, code: "INVALID_CREDENTIALS" })).toBe(false);
    expect(needsCode(new Error("offline"))).toBe(false);
  });

  it("maps account conflicts and credential errors without exposing request data", () => {
    expect(accountErrorMessage({ statusCode: 409 })).toContain("already exists");
    expect(accountErrorMessage({ statusCode: 401 })).toContain("incorrect");
  });
});
