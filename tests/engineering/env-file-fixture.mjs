import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../../scripts/env-files.mjs", import.meta.url));

export function fixture(t, contents) {
  const root = mkdtempSync(join(tmpdir(), "freemancodz-env-test-"));

  t.after(() => rmSync(root, { recursive: true }));
  writeFileSync(join(root, ".env.example"), contents);

  return {
    path(name) {
      return join(root, name);
    },
    run(...args) {
      const result = spawnSync(process.execPath, [script, ...args], {
        cwd: root,
        env: { DATABASE_URL: "fixture-inherited-url" },
        encoding: "utf8",
      });

      const output = result.stdout + result.stderr;

      assert.ifError(result.error);
      assert.doesNotMatch(output, /fixture-private|fixture-inherited|fictional-example-value/);

      return { status: result.status, output };
    },
  };
}
