import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

// Visitors are told what is measured, so every event the site sends must be listed in
// the README's Analytics table (and described on the privacy page, app/privacy/page.tsx).
it("every tracked event is documented", () => {
  const files = ["app", "components"].flatMap((dir) =>
    readdirSync(dir, { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".tsx") || f.endsWith(".ts"))
      .map((f) => readFileSync(join(dir, f), "utf8")),
  );
  const events = new Set(files.flatMap((src) => [...src.matchAll(/track\("([a-z_]+)"/g)].map((m) => m[1])));
  expect(events.size).toBeGreaterThan(0);

  const readme = readFileSync("README.md", "utf8");
  const documented = new Set([...readme.matchAll(/^\| `([a-z_]+)` \|/gm)].map((m) => m[1]));
  expect([...events].filter((e) => !documented.has(e))).toEqual([]);
  expect([...documented].filter((e) => !events.has(e))).toEqual([]);
});
