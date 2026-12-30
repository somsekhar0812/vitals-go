/**
 * Runs every check: pnpm check
 *
 * Database tests need a separate test database, never your normal one:
 *   TEST_DATABASE_URL=postgresql://.../vitalsgo_test pnpm check
 */
import { spawn, spawnSync } from "node:child_process";

const testDatabase = process.env.TEST_DATABASE_URL;
if (testDatabase && !/test/.test(new URL(testDatabase).pathname)) {
  console.error('TEST_DATABASE_URL must name a database with "test" in it, because tests change its data.');
  process.exit(1);
}
const env = testDatabase
  ? { ...process.env, DATABASE_URL: testDatabase, RUN_INTEGRATION_TESTS: "true" }
  : process.env;

/** Runs a command and returns whether it passed, printing output only when it fails. */
function run(name, args) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn("pnpm", args, { env: { ...env, CI: "1", NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("close", (code) => {
      console.log(`${code === 0 ? "PASS" : "FAIL"}  ${name} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
      if (code !== 0) console.log(output);
      resolve(code === 0);
    });
  });
}

const packages = spawnSync("pnpm", ["--filter", "./packages/*", "build"], { stdio: "inherit" });
if (packages.status !== 0) process.exit(1);
if (testDatabase) {
  const ready = (await run("Test database migrations", ["db:migrate:deploy"])) && (await run("Test data", ["db:seed"]));
  if (!ready) process.exit(1);
} else {
  console.log("NOTE  Database tests are skipped. Set TEST_DATABASE_URL to include them.");
}
const results = await Promise.all([
  run("Types", ["typecheck"]),
  run("Lint", ["lint"]),
  run("API tests", ["test"]),
  run("Mobile tests", ["--filter", "@vitalsgo/mobile", "test"]),
]);
process.exit(results.every(Boolean) ? 0 : 1);
