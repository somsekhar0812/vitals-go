import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaService } from "../database/prisma.service.js";
import { AuthService } from "./auth.service.js";
import { LOGIN_WINDOW_MS, LoginAttemptLimiter, MAX_FAILED_LOGINS } from "./login-attempt-limiter.js";

const blocked = { status: 429, response: { code: "TOO_MANY_LOGIN_ATTEMPTS" } };

describe("login attempt limit", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  function setup() {
    const findUnique = vi.fn().mockResolvedValue(null);
    const auth = new AuthService(
      { user: { findUnique } } as unknown as PrismaService,
      new LoginAttemptLimiter(),
    );
    const login = (email: string) => auth.login({ email, password: "wrong-password-123" });
    return { findUnique, login };
  }

  it("blocks an email after repeated failures, whatever its letter case, but not other emails", async () => {
    const { findUnique, login } = setup();
    for (let i = 0; i < MAX_FAILED_LOGINS; i += 1) {
      await expect(login("a@example.test")).rejects.toMatchObject({ status: 401 });
    }
    await expect(login("A@Example.test")).rejects.toMatchObject(blocked);
    expect(findUnique).toHaveBeenCalledTimes(MAX_FAILED_LOGINS);
    await expect(login("b@example.test")).rejects.toMatchObject({ status: 401 });
  });

  it("does not let parallel guesses exceed the limit", async () => {
    const { findUnique, login } = setup();
    await Promise.allSettled(Array.from({ length: 20 }, () => login("a@example.test")));
    expect(findUnique).toHaveBeenCalledTimes(MAX_FAILED_LOGINS);
  });

  it("allows sign-in again once the window ends, and resets after a success", () => {
    const limiter = new LoginAttemptLimiter();
    const fill = () => { for (let i = 0; i < MAX_FAILED_LOGINS; i += 1) limiter.begin("a@example.test"); };
    fill();
    expect(() => limiter.begin("a@example.test")).toThrow();
    vi.advanceTimersByTime(LOGIN_WINDOW_MS);
    fill();
    limiter.succeeded("a@example.test");
    expect(fill).not.toThrow();
  });
});
