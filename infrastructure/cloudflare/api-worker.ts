import { DurableObject } from "cloudflare:workers";

/**
 * Runs the API (apps/api, a normal Node.js server) in a Cloudflare Container.
 * One container serves every request; its state is all in PostgreSQL and R2.
 */
interface Env {
  API: DurableObjectNamespace<ApiContainer>;
  [setting: string]: unknown;
}

const PORT = 3001;
const SLEEP_AFTER_MS = 30 * 60 * 1000;
const START_TIMEOUT_MS = 45_000;

/** Settings passed to the API. Set them with `pnpm cloud:api`; none are stored in the code. */
const SETTINGS = [
  "DATABASE_URL", "CORS_ORIGINS", "APP_URL", "GOOGLE_MAPS_API_KEY",
  "STORAGE_ENDPOINT", "STORAGE_BUCKET", "STORAGE_ACCESS_KEY_ID", "STORAGE_SECRET_ACCESS_KEY", "STORAGE_REGION",
  "SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "MAIL_FROM", "TWO_FACTOR_KEY", "CLAMAV_HOST", "CLAMAV_PORT",
  "HPR_SESSION_URL", "HPR_LOOKUP_URL", "HPR_CLIENT_ID", "HPR_CLIENT_SECRET",
];

export class ApiContainer extends DurableObject<Env> {
  private starting: Promise<void> | null = null;

  override async fetch(request: Request): Promise<Response> {
    try {
      await this.ready();
    } catch (error) {
      console.error("API container did not start:", error instanceof Error ? error.message : "unknown error");
      return Response.json(
        { statusCode: 503, code: "SERVICE_STARTING", message: "VitalsGo is starting. Please try again in a moment." },
        { status: 503, headers: { "retry-after": "5" } },
      );
    }
    const url = new URL(request.url);
    return this.ctx.container!.getTcpPort(PORT).fetch(new Request(`http://api${url.pathname}${url.search}`, request));
  }

  /** Requests that arrive together share one start. */
  private ready(): Promise<void> {
    this.starting ??= this.start().finally(() => { this.starting = null; });
    return this.starting;
  }

  private async start(): Promise<void> {
    const container = this.ctx.container;
    if (!container) throw new Error("No container is configured");
    const image = container.images.api;
    // A new deployment has a new image: replace the old container the next time it is used.
    if (container.running && (await this.ctx.storage.get("image")) !== image) await container.destroy();
    if (container.running && (await this.healthy())) return;
    if (!container.running) {
      if (!this.env.DATABASE_URL) throw new Error("DATABASE_URL is not set; run pnpm cloud:api");
      const env: Record<string, string> = { NODE_ENV: "production", PORT: String(PORT), TRUST_PROXY_HOPS: "1" };
      for (const name of SETTINGS) {
        const value = this.env[name];
        if (typeof value === "string" && value) env[name] = value;
      }
      container.start({ image, instance: "basic", enableInternet: true, env });
      this.ctx.waitUntil(container.monitor().catch((error: unknown) => console.error("API container stopped:", String(error))));
      await this.ctx.storage.put("image", image);
      await container.setInactivityTimeout(SLEEP_AFTER_MS);
    }
    const deadline = Date.now() + START_TIMEOUT_MS;
    while (!(await this.healthy())) {
      if (!container.running) throw new Error("it stopped while starting; check its settings");
      if (Date.now() > deadline) throw new Error("it took too long");
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }

  private async healthy(): Promise<boolean> {
    try {
      const response = await this.ctx.container!.getTcpPort(PORT).fetch("http://api/api/health", { signal: AbortSignal.timeout(3_000) });
      await response.body?.cancel();
      return response.ok;
    } catch {
      return false;
    }
  }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith("/api/")) return new Response("VitalsGo API", { status: pathname === "/" ? 200 : 404 });
    const headers = new Headers(request.headers);
    // Cloudflare sets this itself, so callers cannot fake their address to avoid sign-in limits.
    headers.delete("x-forwarded-for");
    const address = request.headers.get("cf-connecting-ip");
    if (address) headers.set("x-forwarded-for", address);
    return env.API.getByName("main", { locationHint: "apac" }).fetch(new Request(request, { headers }));
  },
} satisfies ExportedHandler<Env>;
