import { execFileSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { expect, it } from "vitest";

const app = resolve(__dirname, "..");

it("gives the Android build an Expo class that exists", () => {
  const expo = realpathSync(join(app, "node_modules/expo"));
  const tool = dirname(createRequire(join(expo, "package.json")).resolve("expo-modules-autolinking/package.json"));
  const output = execFileSync(
    process.execPath,
    [join(tool, "bin/expo-modules-autolinking.js"), "react-native-config", "--json", "--platform", "android"],
    // pnpm sets NODE_PATH for tests, which hides the problem; Expo's servers do not.
    { cwd: app, encoding: "utf8", env: { ...process.env, NODE_PATH: "" } },
  );
  const path: string = JSON.parse(output).dependencies.expo.platforms.android.packageImportPath;
  const name = path.replace(/^import /, "").replace(/;$/, "");
  expect(name).toBe("expo.modules.ExpoModulesPackage");
  expect(existsSync(join(expo, "android/src/main/java", `${name.replaceAll(".", "/")}.kt`))).toBe(true);
}, 30_000);
