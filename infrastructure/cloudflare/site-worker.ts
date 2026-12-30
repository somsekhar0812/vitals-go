/**
 * Serves one website (traveler, hospital or admin) as plain files, and passes
 * /api on to the API so the browser only ever talks to one address.
 */
interface Env {
  ASSETS: Fetcher;
  /** Where the API runs when it is not on Cloudflare, for example on Render. */
  API_ORIGIN?: string;
  /** Used instead when the API runs in a Cloudflare Container. */
  API?: Fetcher;
}

const STARTING_SCRIPT = "/vitalsgo-starting.js";

function starting(): Response {
  return Response.json(
    { statusCode: 503, code: "SERVICE_STARTING", message: "VitalsGo is starting. This can take about a minute. Please try again shortly." },
    { status: 503, headers: { "retry-after": "10", "cache-control": "no-store" } },
  );
}

async function callApi(request: Request, env: Env): Promise<Response> {
  if (env.API) return env.API.fetch(request);
  if (!env.API_ORIGIN) return starting();
  const { pathname, search } = new URL(request.url);
  try {
    const response = await fetch(new Request(new URL(pathname + search, env.API_ORIGIN), request), { redirect: "manual" });
    // While a free server wakes up, its host may answer with its own web page.
    const type = response.headers.get("content-type") ?? "";
    return response.status >= 500 && !type.includes("application/json") ? starting() : response;
  } catch {
    return starting();
  }
}

/**
 * Lets a page run only its own scripts, so injected code cannot act for the
 * person signed in. Each script in the built page gets a one-time number.
 */
function contentPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://tile.openstreetmap.org",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/** Wakes the API as soon as a page opens, and explains the wait if there is one. */
const startingScript = `(() => {
  let note;
  const show = () => {
    note = document.createElement("div");
    note.setAttribute("role", "status");
    note.textContent = "VitalsGo is starting. This can take about a minute…";
    note.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:9999;padding:10px 16px;text-align:center;font:600 14px system-ui;color:#fff;background:#123B5D";
    document.body.append(note);
  };
  const timer = setTimeout(show, 2500);
  const started = Date.now();
  const check = () => fetch("/api/health", { cache: "no-store" }).then((r) => { if (!r.ok) throw 0; }).then(() => {
    clearTimeout(timer);
    if (note) location.reload();
  }).catch(() => {
    if (Date.now() - started < 180000) return setTimeout(check, 4000);
    if (note) note.textContent = "VitalsGo is not available right now. Please try again later.";
  });
  check();
})();`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    // Passwords and records must never travel unencrypted.
    if (url.protocol === "http:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }
    if (pathname.startsWith("/api/")) return callApi(request, env);
    if (pathname === STARTING_SCRIPT) {
      return new Response(startingScript, { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=300" } });
    }
    // The page and its one-time numbers must arrive together, so an old saved page is never reused.
    const fresh = new Request(request);
    fresh.headers.delete("if-none-match");
    const file = await env.ASSETS.fetch(fresh);
    const response = new Response(file.body, file);
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("Strict-Transport-Security", "max-age=31536000");
    if (!response.headers.get("content-type")?.includes("text/html")) return response;
    const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
    response.headers.set("Content-Security-Policy", contentPolicy(nonce));
    response.headers.set("Cache-Control", "no-store");
    response.headers.delete("etag");
    return new HTMLRewriter()
      .on("script", { element: (script) => void script.setAttribute("nonce", nonce) })
      .on("body", { element: (body) => void body.append(`<script src="${STARTING_SCRIPT}" defer></script>`, { html: true }) })
      .transform(response);
  },
} satisfies ExportedHandler<Env>;
