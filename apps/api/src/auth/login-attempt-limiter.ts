import { HttpStatus, Injectable } from "@nestjs/common";
import { apiError } from "../appointments/api-error.js";

export const MAX_FAILED_LOGINS = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED_ACCOUNTS = 10_000;

/**
 * Limits failed sign-ins per email. It is keyed by email rather than IP because
 * web sign-ins all arrive through the Next.js proxy and share one address.
 * Counts live in this process: they reset on restart and are not shared between
 * API instances.
 */
@Injectable()
export class LoginAttemptLimiter {
  private readonly attempts = new Map<string, { count: number; resetsAt: number }>();

  /** Counts the attempt before the password check, so parallel guesses cannot slip through. */
  begin(email: string): void {
    const now = Date.now();
    const current = this.attempts.get(email);
    if (current && current.resetsAt > now) {
      if (current.count >= MAX_FAILED_LOGINS) {
        const minutes = Math.ceil((current.resetsAt - now) / 60_000);
        throw apiError(
          HttpStatus.TOO_MANY_REQUESTS,
          "TOO_MANY_LOGIN_ATTEMPTS",
          `Too many sign-in attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
        );
      }
      current.count += 1;
      return;
    }
    // Entries are stored in expiry order, so the first one is always the oldest.
    this.attempts.delete(email);
    if (this.attempts.size >= MAX_TRACKED_ACCOUNTS) {
      this.attempts.delete(this.attempts.keys().next().value!);
    }
    this.attempts.set(email, { count: 1, resetsAt: now + LOGIN_WINDOW_MS });
  }

  succeeded(email: string): void {
    this.attempts.delete(email);
  }
}
