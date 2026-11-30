import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("tools/build-web.mjs builds both pages", () => {
  execFileSync(process.execPath, [join(root, "tools", "build-web.mjs")], { cwd: root, stdio: "pipe" });
  for (const f of ["www/index.html", "dist/slab-plates.html"]) {
    const p = join(root, f);
    assert.ok(existsSync(p), `${f} exists`);
    assert.ok(readFileSync(p, "utf8").includes("typeMatchModule"), `${f} contains typeMatchModule`);
  }
});
