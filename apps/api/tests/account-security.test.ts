import { integration, uniqueEmail } from "./integration.js";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountEmailService } from "../src/auth/account-email.service.js";
import { AuthGuard } from "../src/auth/auth.guard.js";
import { TwoFactorService } from "../src/auth/two-factor.service.js";
import { AuthService } from "../src/auth/auth.service.js";
import { LOGIN_PER_EMAIL, RateLimiter } from "../src/common/rate-limiter.service.js";
import { PrismaService } from "../src/database/prisma.service.js";
import type { MailService } from "../src/notifications/mail.service.js";

const PASSWORD = "Synthetic-Pass-1234";
const NEW_PASSWORD = "Another-Pass-5678";
const prisma = new PrismaService();
const send = vi.fn().mockResolvedValue("SENT");
const mail = { configured: true, send } as unknown as MailService;
const limits = new RateLimiter(prisma);
const accounts = new AccountEmailService(prisma, mail, limits);
const twoFactor = new TwoFactorService(prisma, limits, mail);
const auth = new AuthService(prisma, limits, accounts, twoFactor);

async function linkFrom(kind: string, to: string): Promise<string> {
  return vi.waitFor(() => {
    const call = send.mock.calls.findLast(([address, , text]) => address === to && text.includes(`#${kind}=`));
    if (!call) throw new Error("email not sent yet");
    return new RegExp(`#${kind}=([\\w-]+)`).exec(call[2])![1];
  });
}
const code = (value: string) => ({ response: { code: value } });

describe.skipIf(!integration)("account security", () => {
  let email: string;
  let userId: string;
  beforeEach(async () => {
    send.mockClear();
    email = uniqueEmail("security");
    userId = (await auth.register({ email, password: PASSWORD, fullName: "Synthetic Person" })).user.id;
  });
  afterAll(async () => {
    await prisma.accessAuditLog.deleteMany({ where: { actor: { email: { startsWith: "security-" } } } });
    await prisma.user.deleteMany({ where: { email: { startsWith: "security-" } } });
    await prisma.$disconnect();
  });

  it("blocks sign-in after five failures, even when guesses arrive together", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 12 }, () => auth.login({ email: email.toUpperCase(), password: "wrong-password-123" })),
    );
    const statuses = results.map((r) => (r.status === "rejected" ? r.reason.getStatus() : 200));
    expect(statuses.filter((s) => s === 401)).toHaveLength(5);
    expect(statuses.filter((s) => s === 429)).toHaveLength(7);
    await expect(auth.login({ email, password: PASSWORD })).rejects.toMatchObject(code("TOO_MANY_LOGIN_ATTEMPTS"));
    // A second API instance sees the same count.
    await expect(new RateLimiter(prisma).hit(LOGIN_PER_EMAIL, email)).rejects.toMatchObject({ status: 429 });
  });

  it("clears the count after a success and when the window ends", async () => {
    for (let i = 0; i < 4; i += 1) await expect(auth.login({ email, password: "wrong-password-123" })).rejects.toThrow();
    await auth.login({ email, password: PASSWORD });
    for (let i = 0; i < 5; i += 1) await expect(auth.login({ email, password: "wrong-password-123" })).rejects.toMatchObject({ status: 401 });
    const rule = { scope: "test-window", max: 1, windowMs: -1 };
    await limits.hit(rule, email);
    await expect(limits.hit(rule, email)).resolves.toBeUndefined();
    await limits.clear(rule, email);
  });

  describe("staying signed in", () => {
    const DAY = 24 * 60 * 60 * 1000;
    const daysLeft = async (id: string) => Math.round(((await prisma.userSession.findUniqueOrThrow({ where: { id } })).expiresAt.getTime() - Date.now()) / DAY);
    const guard = new AuthGuard({ getAllAndOverride: () => false } as never, prisma);
    const open = (token: string) => guard.canActivate({
      getHandler: () => undefined, getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => ({ headers: { authorization: `Bearer ${token}` } }) }),
    } as never);
    const signIn = async () => {
      const token = (await auth.login({ email, password: PASSWORD })).accessToken;
      const session = await prisma.userSession.findFirstOrThrow({ where: { userId }, orderBy: { createdAt: "desc" } });
      return { token, id: session.id };
    };

    it("keeps a traveler signed in while they use VitalsGo", async () => {
      const { token, id } = await signIn();
      await open(token);
      expect(await daysLeft(id)).toBe(90);
      await prisma.userSession.update({ where: { id }, data: { expiresAt: new Date(Date.now() + 70 * DAY) } });
      await open(token);
      expect(await daysLeft(id)).toBe(70);
      await prisma.userSession.update({ where: { id }, data: { expiresAt: new Date(Date.now() + DAY) } });
      await open(token);
      expect(await daysLeft(id)).toBe(90);
    });

    it("never brings back a sign-in that was ended or ran out", async () => {
      const { token, id } = await signIn();
      await prisma.userSession.update({ where: { id }, data: { expiresAt: new Date(Date.now() - 1000) } });
      await expect(open(token)).rejects.toMatchObject({ status: 401 });
      const other = await signIn();
      await auth.logout(userId, other.id);
      await expect(open(other.token)).rejects.toMatchObject({ status: 401 });
    });

    it("does not extend an administrator's sign-in", async () => {
      await prisma.user.update({ where: { id: userId }, data: { platformRole: "ADMIN" } });
      const { token, id } = await signIn();
      await open(token);
      expect(await daysLeft(id)).toBe(14);
    });
  });

  it("verifies an email once, and only with a verification link", async () => {
    expect((await auth.getProfile(userId)).emailVerified).toBe(false);
    const token = await linkFrom("verify-email", email);
    await expect(accounts.resetPassword({ token, password: NEW_PASSWORD })).rejects.toMatchObject(code("LINK_INVALID"));
    await accounts.verify({ token });
    expect((await auth.getProfile(userId)).emailVerified).toBe(true);
    await expect(accounts.verify({ token })).rejects.toMatchObject(code("LINK_INVALID"));
  });

  it("resets a password once, signs out every device and lifts a login block", async () => {
    for (let i = 0; i < 6; i += 1) await expect(auth.login({ email, password: "wrong-password-123" })).rejects.toThrow();
    await accounts.forgotPassword({ email });
    const token = await linkFrom("reset-password", email);
    const uses = await Promise.allSettled([1, 2].map(() => accounts.resetPassword({ token, password: NEW_PASSWORD })));
    expect(uses.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await prisma.userSession.count({ where: { userId, revokedAt: null } })).toBe(0);
    await expect(auth.login({ email, password: PASSWORD })).rejects.toMatchObject({ status: 401 });
    await auth.login({ email, password: NEW_PASSWORD });
  });

  it("gives the same reset answer for unknown emails and rejects expired links", async () => {
    const known = await accounts.forgotPassword({ email });
    const unknown = uniqueEmail("nobody");
    expect(await accounts.forgotPassword({ email: unknown })).toEqual(known);
    const token = await linkFrom("reset-password", email);
    expect(send.mock.calls.some(([to]) => to === unknown)).toBe(false);
    await prisma.emailToken.updateMany({ where: { userId }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await expect(accounts.resetPassword({ token, password: NEW_PASSWORD })).rejects.toMatchObject(code("LINK_INVALID"));
  });

  it("changes a password only with the current one, and keeps this device signed in", async () => {
    await auth.login({ email, password: PASSWORD });
    const [first] = await prisma.userSession.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
    await expect(accounts.changePassword(userId, first.id, { currentPassword: "wrong-password-123", newPassword: NEW_PASSWORD }))
      .rejects.toMatchObject(code("CURRENT_PASSWORD_INCORRECT"));
    await accounts.changePassword(userId, first.id, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD });
    const active = await prisma.userSession.findMany({ where: { userId, revokedAt: null } });
    expect(active.map((session) => session.id)).toEqual([first.id]);
  });
});
