import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { apiError } from "../appointments/api-error.js";

export interface RegistryDoctor {
  hprId: string;
  name: string;
  qualifications: string | null;
  registrationNumber: string;
  medicalCouncil: string;
}

/**
 * Looks up one doctor in India's Healthcare Professionals Registry (ABDM HPR).
 *
 * NOT YET CONFIRMED AGAINST THE REAL SERVICE. The official request and response
 * format is only in documents given to registered ABDM integrators. When you
 * have them, check these three things, all in this file:
 *   1. startSession() - how the access token is requested
 *   2. lookup()       - the request method, headers and body
 *   3. toDoctor()     - the names of the fields in the answer
 * It also has to be confirmed whether the doctor must agree to each lookup.
 *
 * It stays off until all HPR_* settings are present, and it refuses any answer
 * it does not fully understand instead of saving partial details.
 */
@Injectable()
export class HprRegistryAdapter {
  private readonly logger = new Logger("HprRegistry");
  private session: { token: string; expiresAt: number } | null = null;

  private get settings() {
    const { HPR_SESSION_URL, HPR_LOOKUP_URL, HPR_CLIENT_ID, HPR_CLIENT_SECRET } = process.env;
    return HPR_SESSION_URL && HPR_LOOKUP_URL && HPR_CLIENT_ID && HPR_CLIENT_SECRET
      ? { sessionUrl: HPR_SESSION_URL, lookupUrl: HPR_LOOKUP_URL, clientId: HPR_CLIENT_ID, clientSecret: HPR_CLIENT_SECRET }
      : null;
  }

  get configured(): boolean {
    return this.settings !== null;
  }

  async lookup(hprId: string): Promise<RegistryDoctor> {
    const settings = this.settings;
    if (!settings) {
      throw apiError(HttpStatus.SERVICE_UNAVAILABLE, "REGISTRY_NOT_CONFIGURED", "The government registry is not connected yet. Enter the doctor's details yourself.");
    }
    const token = await this.startSession(settings);
    const answer = await this.request(settings.lookupUrl.replace("{hprId}", encodeURIComponent(hprId)), {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ hprId }),
    });
    if (answer.status === 404) {
      throw apiError(HttpStatus.NOT_FOUND, "REGISTRY_DOCTOR_NOT_FOUND", "No doctor was found in the government registry with that HPR ID.");
    }
    if (answer.status === 401 || answer.status === 403) this.session = null;
    if (answer.status !== 200) throw this.unavailable(`lookup answered ${answer.status}`);
    return this.toDoctor(answer.body, hprId);
  }

  private async startSession(settings: { sessionUrl: string; clientId: string; clientSecret: string }): Promise<string> {
    if (this.session && this.session.expiresAt > Date.now()) return this.session.token;
    const answer = await this.request(settings.sessionUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ clientId: settings.clientId, clientSecret: settings.clientSecret }),
    });
    const { accessToken, expiresIn } = answer.body;
    if (answer.status !== 200 || typeof accessToken !== "string") throw this.unavailable(`session answered ${answer.status}`);
    const seconds = typeof expiresIn === "number" && expiresIn > 60 ? expiresIn - 30 : 60;
    this.session = { token: accessToken, expiresAt: Date.now() + seconds * 1000 };
    return accessToken;
  }

  private toDoctor(body: Record<string, unknown>, hprId: string): RegistryDoctor {
    const text = (field: string): string | null => {
      const value = body[field];
      return typeof value === "string" && value.trim() && value.length <= 300 ? value.trim() : null;
    };
    const name = text("name");
    const registrationNumber = text("registrationNumber");
    const medicalCouncil = text("medicalCouncil");
    if (body.hprId !== hprId || !name || !registrationNumber || !medicalCouncil) throw this.unavailable("answer was not in the expected format");
    return { hprId, name, registrationNumber, medicalCouncil, qualifications: text("qualifications") };
  }

  private async request(url: string, init: RequestInit): Promise<{ status: number; body: Record<string, unknown> }> {
    try {
      const response = await fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(10_000) });
      const body: unknown = await response.json().catch(() => null);
      return { status: response.status, body: body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {} };
    } catch {
      throw this.unavailable("could not be reached");
    }
  }

  /** Logs only the kind of failure, never the ID, token or answer. */
  private unavailable(reason: string) {
    this.logger.error(`Registry ${reason}.`);
    return apiError(HttpStatus.SERVICE_UNAVAILABLE, "REGISTRY_UNAVAILABLE", "The government registry could not confirm this doctor right now. Try again, or enter the details yourself.");
  }
}
