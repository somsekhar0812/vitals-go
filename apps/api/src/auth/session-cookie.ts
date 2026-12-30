import type { CookieOptions } from "express";

/**
 * Websites keep the sign-in key in a cookie that page scripts cannot read. They
 * name themselves in a header, which does two jobs: each website gets its own
 * cookie, and another site cannot use the cookie, because browsers do not let it
 * add this header. Phone apps send no header and keep using the Bearer token.
 */
export const CLIENT_HEADER = "x-vitalsgo-client";
const WEBSITES = ["traveler", "hospital", "admin", "property"];
/** The longest browsers allow. The server decides when a sign-in really ends. */
const COOKIE_MS = 400 * 24 * 60 * 60 * 1000;

type Headers = Record<string, string | string[] | undefined>;
export interface CookieResponse {
  cookie(name: string, value: string, options: CookieOptions): unknown;
  clearCookie(name: string, options: CookieOptions): unknown;
}

const secure = () => process.env.NODE_ENV === "production";
const options = (): CookieOptions => ({ httpOnly: true, secure: secure(), sameSite: "strict", path: "/" });

/** The cookie name for the website that sent this request, or null for a phone app. */
export function websiteCookie(headers: Headers): string | null {
  const website = headers[CLIENT_HEADER];
  if (typeof website !== "string" || !WEBSITES.includes(website)) return null;
  // Browsers accept __Host- cookies only over https, and only from this exact address.
  return `${secure() ? "__Host-" : ""}vitalsgo-${website}`;
}

export function cookieToken(headers: Headers): string | null {
  const name = websiteCookie(headers);
  if (!name || typeof headers.cookie !== "string") return null;
  for (const part of headers.cookie.split(";")) {
    const [key, value] = part.trim().split("=");
    if (key === name) return value ?? null;
  }
  return null;
}

export function saveCookie(headers: Headers, response: CookieResponse, token: string): boolean {
  const name = websiteCookie(headers);
  if (!name) return false;
  response.cookie(name, token, { ...options(), maxAge: COOKIE_MS });
  return true;
}

export function clearCookie(headers: Headers, response: CookieResponse): void {
  const name = websiteCookie(headers);
  if (name) response.clearCookie(name, options());
}

/** Gives a website its cookie and keeps the key out of the answer; a phone app gets the key itself. */
export function deliverSession<T extends { accessToken: string }>(headers: Headers, response: CookieResponse, session: T): T | Omit<T, "accessToken"> {
  if (!saveCookie(headers, response, session.accessToken)) return session;
  const { accessToken: _hidden, ...rest } = session;
  return rest;
}
