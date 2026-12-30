import { expect, it } from "vitest";
import { authenticatorLink, spacedKey } from "./two-step.logic";

it("prepares the key for an authenticator app", () => {
  expect(authenticatorLink("ABCDEFGH")).toBe("otpauth://totp/VitalsGo?secret=ABCDEFGH&issuer=VitalsGo");
  expect(spacedKey("ABCDEFGHIJ")).toBe("ABCD EFGH IJ");
});
