import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { colors } from "./colors";

it("uses the same colours as the websites", () => {
  const css = readFileSync(resolve(__dirname, "../../../../packages/theme/theme.css"), "utf8");
  const web = Object.fromEntries([...css.matchAll(/--vg-([a-z-]+):\s*(#[0-9A-Fa-f]{6});/g)].map(([, name, value]) => [name, value.toUpperCase()]));
  for (const [name, value] of Object.entries(colors)) {
    const token = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    expect(web[token], token).toBe(value.toUpperCase());
  }
});
