/**
 * Serves one website (traveler, hospital or admin) as plain files, and passes
 * /api on to the API Worker so the browser only ever talks to one address.
 */
interface Env {
  ASSETS: Fetcher;
  API: Fetcher;
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname.startsWith("/api/")) return env.API.fetch(request);
    const file = await env.ASSETS.fetch(request);
    const response = new Response(file.body, file);
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("Strict-Transport-Security", "max-age=31536000");
    return response;
  },
} satisfies ExportedHandler<Env>;
