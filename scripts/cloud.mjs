/**
 * Puts one part of VitalsGo on Cloudflare at a time:
 *   pnpm cloud:check | cloud:database | cloud:first-admin | cloud:test-hospital | cloud:api | cloud:web | cloud:hospital | cloud:admin
 *
 * Settings come from apps/api/.env.production, which Git ignores.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

const { parse } = createRequire(new URL("../apps/api/package.json", import.meta.url))("dotenv");
const SETTINGS_FILE = "apps/api/.env.production";
const SITES = { web: "traveler-web", hospital: "provider-portal", admin: "admin-portal" };
/** Everything the API needs when it runs in a Cloudflare Container. On Render, set these there instead. */
const CONTAINER_SETTINGS = ["DATABASE_URL", "APP_URL", "CORS_ORIGINS", "STORAGE_ENDPOINT", "STORAGE_BUCKET", "STORAGE_ACCESS_KEY_ID", "STORAGE_SECRET_ACCESS_KEY", "SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "MAIL_FROM", "TWO_FACTOR_KEY"];
const NEVER_LIVE = ["SAMPLE_STAFF_PASSWORD", "SAMPLE_TRAVELER_PASSWORD", "BOOTSTRAP_ADMIN_PASSWORD"];

function run(command, args, env = {}) {
  const { status } = spawnSync(command, args, { stdio: "inherit", env: { ...process.env, ...env } });
  if (status !== 0) process.exit(status ?? 1);
}
function wrangler(...args) {
  run("pnpm", ["--filter", "@vitalsgo/cloudflare", "exec", "wrangler", ...args]);
}
function stop(message) {
  console.error(`\n${message}`);
  process.exit(1);
}

/** Names what is wrong without printing any value. */
function settings(required) {
  if (!existsSync(SETTINGS_FILE)) stop(`Create ${SETTINGS_FILE} first. See docs/DEPLOY.md.`);
  const values = parse(readFileSync(SETTINGS_FILE));
  const problems = required.filter((name) => !values[name]).map((name) => `${name} is empty`);
  if (/@(localhost|127\.0\.0\.1)[:/]/.test(values.DATABASE_URL ?? "")) problems.push("DATABASE_URL points to this computer, not an online database");
  if (values.DATABASE_URL && !/sslmode=(require|verify-full)/.test(values.DATABASE_URL)) problems.push("DATABASE_URL must end with sslmode=require");
  for (const name of ["APP_URL", "CORS_ORIGINS", "API_ORIGIN"]) {
    for (const address of (values[name] ?? "").split(",").filter(Boolean)) {
      if (!/^https:\/\/[^/\s]+$/.test(address.trim())) problems.push(`${name} must use https:// addresses with nothing after the name`);
    }
  }
  for (const name of NEVER_LIVE) if (values[name]) problems.push(`${name} must not be in the live settings`);
  if (problems.length) stop(`Fix ${SETTINGS_FILE}:\n- ${[...new Set(problems)].join("\n- ")}`);
  return values;
}

/** Asks in the terminal, so a password is not left in the command history. */
function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const terminal = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    terminal.question(question, (answer) => { terminal.close(); if (hidden) console.log(); resolve(answer); });
    if (hidden) terminal._writeToOutput = () => {};
  });
}

const target = process.argv[2];
if (target === "check") {
  settings(["DATABASE_URL", "API_ORIGIN"]);
  console.log("Live settings look complete.");
  wrangler("whoami");
} else if (target === "database") {
  run("pnpm", ["db:migrate:deploy"], { DATABASE_URL: settings(["DATABASE_URL"]).DATABASE_URL });
} else if (target === "test-hospital") {
  run("pnpm", ["--filter", "@vitalsgo/api", "db:add-sample-hospital"], { DATABASE_URL: settings(["DATABASE_URL"]).DATABASE_URL });
} else if (target === "first-admin") {
  const { DATABASE_URL } = settings(["DATABASE_URL"]);
  const email = await ask("Admin email (a real one you can open): ");
  const password = await ask("New password, 12 or more characters (hidden while you type): ", true);
  run("pnpm", ["db:bootstrap-admin"], { DATABASE_URL, BOOTSTRAP_ADMIN_EMAIL: email, BOOTSTRAP_ADMIN_PASSWORD: password });
} else if (target === "api") {
  const values = settings(CONTAINER_SETTINGS);
  const folder = mkdtempSync(join(tmpdir(), "vitalsgo-"));
  const file = join(folder, "secrets.json");
  try {
    writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(values).filter(([, value]) => value))), { mode: 0o600 });
    // Uploaded with the code, so the API never runs without its settings.
    const { status } = spawnSync("pnpm", ["--filter", "@vitalsgo/cloudflare", "exec", "wrangler", "deploy", "-c", "api.wrangler.jsonc", "--secrets-file", file], { stdio: "inherit" });
    process.exitCode = status ?? 1;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
} else if (target in SITES) {
  const { API_ORIGIN } = settings(["API_ORIGIN"]);
  run("pnpm", ["--filter", "./packages/*", "build"]);
  run("pnpm", ["--filter", `@vitalsgo/${SITES[target]}`, "build"], { STATIC_SITE: "1", NEXT_TELEMETRY_DISABLED: "1" });
  wrangler("deploy", "-c", `${target}.wrangler.jsonc`, "--var", `API_ORIGIN:${API_ORIGIN}`);
} else {
  stop("Choose one: check, database, first-admin, test-hospital, api, web, hospital or admin.");
}
