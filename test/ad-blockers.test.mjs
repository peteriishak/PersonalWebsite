// Ad blockers hide elements whose class or id looks like an advert: `.ad-top`, `.ad-card` and thousands more.
// The admin panel once used "ad-" as short for "admin" and was an empty page for anyone with a blocker.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import test from "node:test";

test("no class or id looks like an advert", () => {
  const files = execFileSync("git", ["ls-files", "*.html", "*.css", "*.js"], { encoding: "utf8" }).split("\n").filter((f) => f && fs.existsSync(f));
  assert.ok(files.includes("admin/index.html"));
  const bad = [];
  for (const f of files) {
    const found = fs.readFileSync(f, "utf8").match(/(?<=[\s"'`.#])(ads?|advert|sponsored|adsense)[-_][a-z][\w-]*/g);
    if (found) bad.push(`${f}: ${[...new Set(found)].join(", ")}`);
  }
  assert.deepEqual(bad, []);
});
