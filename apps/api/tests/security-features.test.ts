import { HOSPITAL_A, integration, uniqueEmail } from "./integration.js";
import { createServer, type Server } from "node:net";
import type { AddressInfo } from "node:net";
import { deflateSync } from "node:zlib";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountEmailService } from "../src/auth/account-email.service.js";
import { AuthGuard } from "../src/auth/auth.guard.js";
import { AuthService } from "../src/auth/auth.service.js";
import { cookieToken, deliverSession, websiteCookie } from "../src/auth/session-cookie.js";
import { base32, codeAt, currentStep, matchingStep } from "../src/auth/totp.js";
import { TwoFactorService } from "../src/auth/two-factor.service.js";
import { RateLimiter } from "../src/common/rate-limiter.service.js";
import { PrismaService } from "../src/database/prisma.service.js";
import { pdfProblem } from "../src/medical-records/pdf-safety.js";
import { VirusScanner } from "../src/medical-records/virus-scanner.service.js";
import type { MailService } from "../src/notifications/mail.service.js";

const code = (value: string) => ({ response: { code: value } });
const PASSWORD = "Synthetic-Pass-1234";

it("makes the same codes as the published RFC 6238 examples", () => {
  const secret = Buffer.from("12345678901234567890");
  expect(codeAt(secret, currentStep(59_000))).toBe("287082");
  expect(codeAt(secret, currentStep(1_111_111_109_000))).toBe("081804");
  expect(base32(secret)).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  expect(matchingStep(secret, "287082", 85_000)).toBe(1);
  expect(matchingStep(secret, "287082", 150_000)).toBeNull();
});

describe("website sign-in cookie", () => {
  afterEach(() => vi.unstubAllEnvs());
  const response = () => ({ cookie: vi.fn(), clearCookie: vi.fn() });

  it("gives websites a hidden cookie and phones the key", () => {
    vi.stubEnv("NODE_ENV", "production");
    const web = response();
    expect(deliverSession({ "x-vitalsgo-client": "admin" }, web, { accessToken: "secret", user: 1 })).toEqual({ user: 1 });
    expect(web.cookie).toHaveBeenCalledWith("__Host-vitalsgo-admin", "secret", expect.objectContaining({ httpOnly: true, secure: true, sameSite: "strict", path: "/" }));
    const phone = response();
    expect(deliverSession({}, phone, { accessToken: "secret" })).toEqual({ accessToken: "secret" });
    expect(phone.cookie).not.toHaveBeenCalled();
  });

  it("ignores the cookie unless the website names itself", () => {
    const cookie = "other=1; vitalsgo-traveler=abc; vitalsgo-admin=def";
    expect(cookieToken({ cookie })).toBeNull();
    expect(cookieToken({ cookie, "x-vitalsgo-client": "traveler" })).toBe("abc");
    expect(cookieToken({ cookie, "x-vitalsgo-client": "admin" })).toBe("def");
    expect(websiteCookie({ "x-vitalsgo-client": "somewhere-else" })).toBeNull();
  });
});

describe("PDF safety check", () => {
  const pdf = (body: string | Buffer) => Buffer.concat([Buffer.from("%PDF-1.7\n"), Buffer.from(body as string), Buffer.from("\n%%EOF")]);
  const packed = (text: string, settings: string) => Buffer.concat([Buffer.from(`1 0 obj <<${settings}>>\nstream\n`), deflateSync(text), Buffer.from("\nendstream endobj")]);

  it("allows ordinary files, including text that only mentions scripts", () => {
    expect(pdfProblem(pdf("1 0 obj <</Type /Catalog /JSONish 1>> endobj"))).toBeNull();
    expect(pdfProblem(pdf(packed("JavaScript is a word", "/Filter /FlateDecode")))).toBeNull();
    expect(pdfProblem(pdf(packed("1 0 <</Type /Page>>", "/Type /ObjStm /Filter /FlateDecode")))).toBeNull();
  });
  it("finds scripts, commands and attachments, also when hidden", () => {
    for (const bad of ["/OpenAction <</S /JavaScript /JS (x)>>", "/J#61vaScript 1", "/S /Launch", "/EmbeddedFiles 1"]) {
      expect(pdfProblem(pdf(`1 0 obj <<${bad}>> endobj`)), bad).toBe("ACTIVE");
    }
    expect(pdfProblem(pdf(packed("1 0 <</S /JavaScript>>", "/Type /ObjStm /Filter /FlateDecode")))).toBe("ACTIVE");
    expect(pdfProblem(pdf("1 0 obj <</Type /ObjStm>>\nstream\nnot packed\nendstream endobj"))).toBe("ACTIVE");
  });
  it("says when a file has a password", () => expect(pdfProblem(pdf("trailer <</Encrypt 5 0 R>>"))).toBe("LOCKED"));
});

describe("virus scanner connection", () => {
  let server: Server;
  let received: Buffer;
  const start = async (answer: string | null) => {
    received = Buffer.alloc(0);
    server = createServer((socket) => {
      socket.on("error", () => undefined);
      socket.on("data", (part) => {
        received = Buffer.concat([received, part]);
        if (received.subarray(-4).equals(Buffer.alloc(4))) socket.end(answer === null ? undefined : `${answer}\0`);
      });
    });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    vi.stubEnv("CLAMAV_HOST", "127.0.0.1");
    vi.stubEnv("CLAMAV_PORT", String((server.address() as AddressInfo).port));
    return new VirusScanner();
  };
  afterEach(() => { vi.unstubAllEnvs(); server?.close(); });

  it("sends the whole file and accepts a clean answer", async () => {
    const file = Buffer.alloc(150_000, 7);
    expect(await (await start("stream: OK")).check(file)).toBeInstanceOf(Date);
    expect(received.length).toBe("zINSTREAM\0".length + file.length + 3 * 4 + 4);
  });
  it("refuses infected files", async () => {
    await expect((await start("stream: Eicar-Test-Signature FOUND")).check(Buffer.from("x"))).rejects.toMatchObject(code("FILE_UNSAFE"));
  });
  it("refuses files when the scanner fails", async () => {
    await expect((await start(null)).check(Buffer.from("x"))).rejects.toMatchObject(code("SCANNER_UNAVAILABLE"));
    await expect((await start("INSTREAM size limit exceeded. ERROR")).check(Buffer.from("x"))).rejects.toMatchObject(code("SCANNER_UNAVAILABLE"));
  });
  it("does nothing until it is set up", async () => expect(await new VirusScanner().check(Buffer.from("x"))).toBeNull());
});

describe.skipIf(!integration)("two-step sign-in and staff logins", () => {
  const prisma = new PrismaService();
  const send = vi.fn().mockResolvedValue("SENT");
  const mail = { configured: false, send } as unknown as MailService;
  const limits = new RateLimiter(prisma);
  const twoFactor = new TwoFactorService(prisma, limits, mail);
  const auth = new AuthService(prisma, limits, new AccountEmailService(prisma, mail, limits), twoFactor);
  let email: string;
  let userId: string;
  const session = async () => (await prisma.userSession.findFirstOrThrow({ where: { userId }, orderBy: { createdAt: "desc" } })).id;
  const fromBase32 = (text: string) => {
    const bits = [...text].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
    return Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  };
  const turnOn = async () => {
    const { secret } = await twoFactor.setup(userId, { password: PASSWORD });
    const key = fromBase32(secret);
    const { recoveryCodes } = await twoFactor.enable(userId, await session(), { code: codeAt(key, currentStep() - 1) });
    return { key, recoveryCodes };
  };

  beforeEach(async () => {
    vi.stubEnv("TWO_FACTOR_KEY", "synthetic-key-for-automated-tests-only");
    email = uniqueEmail("twostep");
    userId = (await auth.register({ email, password: PASSWORD, fullName: "Synthetic Person" })).user.id;
  });
  afterEach(() => vi.unstubAllEnvs());
  afterAll(async () => {
    await prisma.accessAuditLog.deleteMany({ where: { actor: { email: { startsWith: "twostep" } } } });
    await prisma.user.deleteMany({ where: { email: { startsWith: "twostep" } } });
    await prisma.$disconnect();
  });

  it("asks for a code only after a correct password, and accepts each code once", async () => {
    await expect(twoFactor.setup(userId, { password: "wrong-password-123" })).rejects.toMatchObject(code("CURRENT_PASSWORD_INCORRECT"));
    const { key } = await turnOn();
    expect(JSON.stringify(await prisma.twoFactor.findUnique({ where: { userId } }))).not.toContain(base32(key));
    await expect(auth.login({ email, password: "wrong-password-123" })).rejects.toMatchObject(code("INVALID_CREDENTIALS"));
    await expect(auth.login({ email, password: PASSWORD })).rejects.toMatchObject(code("TWO_FACTOR_REQUIRED"));
    const now = codeAt(key, currentStep());
    const tries = await Promise.allSettled([auth.login({ email, password: PASSWORD, code: now }), auth.login({ email, password: PASSWORD, code: now })]);
    expect(tries.filter((t) => t.status === "fulfilled")).toHaveLength(1);
  });

  it("limits code guesses", async () => {
    await turnOn();
    for (let i = 0; i < 5; i += 1) await expect(twoFactor.check(userId, "000000")).rejects.toMatchObject(code("TWO_FACTOR_INCORRECT"));
    await expect(twoFactor.check(userId, "000000")).rejects.toMatchObject({ status: 429 });
  });

  it("signs in once with each recovery code, and turns off with a password and code", async () => {
    const { recoveryCodes } = await turnOn();
    expect(recoveryCodes).toHaveLength(8);
    await auth.login({ email, password: PASSWORD, code: recoveryCodes[0].toLowerCase() });
    await expect(auth.login({ email, password: PASSWORD, code: recoveryCodes[0] })).rejects.toMatchObject(code("TWO_FACTOR_INCORRECT"));
    expect(await twoFactor.status(userId)).toEqual({ available: true, enabled: true, recoveryCodesLeft: 7 });
    await twoFactor.disable(userId, { password: PASSWORD, code: recoveryCodes[1] });
    expect((await auth.login({ email, password: PASSWORD })).accessToken).toBeTruthy();
  });

  it("is off, and says so, until the server has a key", async () => {
    vi.stubEnv("TWO_FACTOR_KEY", "");
    await expect(twoFactor.setup(userId, { password: PASSWORD })).rejects.toMatchObject(code("TWO_FACTOR_NOT_CONFIGURED"));
    expect((await auth.login({ email, password: PASSWORD })).accessToken).toBeTruthy();
  });

  it("removes a staff login at once and can give it back", async () => {
    const staffEmail = uniqueEmail("twostep-staff");
    const input = { email: staffEmail, password: PASSWORD, role: "MANAGER", hospitalId: HOSPITAL_A };
    await auth.createStaffAccount(userId, input);
    const token = (await auth.login({ email: staffEmail, password: PASSWORD })).accessToken;
    const guard = new AuthGuard({ getAllAndOverride: () => false } as never, prisma);
    const open = () => guard.canActivate({ getHandler: () => undefined, getClass: () => undefined, switchToHttp: () => ({ getRequest: () => ({ headers: { authorization: `Bearer ${token}` } }) }) } as never);
    expect(await open()).toBe(true);
    const row = (await auth.listStaff()).items.find((item) => item.email === staffEmail)!;
    await auth.removeStaff(userId, row.id);
    await expect(open()).rejects.toMatchObject({ status: 401 });
    await expect(auth.login({ email: staffEmail, password: PASSWORD })).rejects.toMatchObject(code("INVALID_CREDENTIALS"));
    await expect(auth.removeStaff(userId, row.id)).rejects.toMatchObject(code("STAFF_NOT_FOUND"));
    await auth.createStaffAccount(userId, input);
    expect((await auth.login({ email: staffEmail, password: PASSWORD })).access.memberships).toHaveLength(1);
    await expect(auth.createStaffAccount(userId, { ...input, email })).rejects.toMatchObject(code("ACCOUNT_ALREADY_EXISTS"));
  });
});
