import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  compareBaseline,
  worktreeExists,
  safeCandidate,
  scanFormat,
} from "../../scripts/engineering/check.mjs";
import { checkUrl, meeting, consumer, rule } from "./checker-fixtures.mjs";

test("baseline matches exact syntax, symbol, binding and count; new, increased and stale fail", () => {
  const finding = {
    rule: "ARC-007",
    file: consumer,
    kind: "import",
    target: meeting,
    imported: "run",
    local: "run",
    typeOnly: false,
    syntax: "import",
    line: 1,
    hint: "fix",
  };

  const { line, hint, ...identity } = finding;

  const baseline = [{ ...identity, id: "GAP-test", count: 1 }];

  assert.deepEqual(compareBaseline([finding], baseline), []);
  for (const findings of [
    [],
    [finding, finding],
    [{ ...finding, local: "alias" }],
    [{ ...finding, syntax: "export" }],
    [{ ...finding, target: "src/modules/other/service.ts" }],
  ]) {
    assert.ok(compareBaseline(findings, baseline).length);
  }

  assert.throws(
    () => compareBaseline([finding], [{ ...baseline[0], count: 2 }]),
    /single occurrences/,
  );
});

test("formatter candidates reject sensitive/build paths before content access and include ordinary docs", () => {
  for (const file of [
    ".env",
    ".env.local",
    ".envrc",
    "tokens.json",
    "docs/cookies.json",
    "docs/secrets.md",
    "credentials.json",
    "src/generated/prisma/client.ts",
    "node_modules/pkg/index.js",
    "../outside.md",
  ]) {
    assert.equal(safeCandidate(file), false, file);
  }

  for (const file of [
    "docs/new-guide.md",
    "scripts/engineering/check.mjs",
    "src/app/page.tsx",
    "AGENTS.md",
    ".prettierrc.json",
  ]) {
    assert.equal(safeCandidate(file), true, file);
  }
});

test("formatter fails changed/new/stale hashes, parse errors and symlinks; never reads excluded secrets", async () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "engineering-format-"));

  try {
    writeFileSync(path.join(root, ".prettierrc.json"), '{"semi":true}\n');
    writeFileSync(path.join(root, "example.js"), "const value=1");
    const initial = await scanFormat(root, ["example.js"], []);

    assert.equal(initial.failures.length, 1);
    const program = `import { scanFormat, printResult } from ${JSON.stringify(checkUrl)}; const result = await scanFormat(${JSON.stringify(root)}, ['example.js'], []); process.exitCode = printResult(result.failures, result.findings.length, 'Formatter fixture');`;

    const failed = spawnSync(process.execPath, ["--input-type=module", "-e", program], {
      encoding: "utf8",
    });

    assert.equal(failed.status, 1);
    assert.match(failed.stderr, /STD-004/);
    console.log("Fixture process: STD-004 formatting violation = exit 1");
    const baseline = [{ ...initial.findings[0], id: "GAP-test", count: 1 }];

    assert.equal((await scanFormat(root, ["example.js"], baseline)).failures.length, 0);
    writeFileSync(path.join(root, "example.js"), "const value=2");
    assert.equal((await scanFormat(root, ["example.js"], baseline)).failures.length, 2);
    writeFileSync(path.join(root, "example.js"), "const value = 1;\n");
    const passed = spawnSync(process.execPath, ["--input-type=module", "-e", program], {
      encoding: "utf8",
    });

    assert.equal(passed.status, 0, passed.stderr);
    console.log("Fixture process: formatted file = exit 0");
    assert.match((await scanFormat(root, ["example.js"], baseline)).failures[0].hint, /STALE/);
    writeFileSync(path.join(root, "example.js"), "const = ;");
    await assert.rejects(scanFormat(root, ["example.js"], []));
    // A dangling sensitive-path link proves filtering occurs without opening its target.
    symlinkSync("unreadable-and-nonexistent", path.join(root, ".env.local"));
    await assert.rejects(scanFormat(root, [".env.local"], []), /unsafe/);
    mkdirSync(path.join(root, "docs"));
    symlinkSync("../.env.local", path.join(root, "docs/guide.md"));
    await assert.rejects(scanFormat(root, ["docs/guide.md"], []), /symlink/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("deleted worktree candidates are absent while stale baseline entries remain failures", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "engineering-deletion-"));

  try {
    writeFileSync(path.join(root, "guide.md"), "# Guide\n");
    assert.equal(worktreeExists(root, "guide.md"), true);
    rmSync(path.join(root, "guide.md"));
    assert.equal(worktreeExists(root, "guide.md"), false);
    assert.equal(
      compareBaseline(
        [],
        [{ rule: "STD-004", file: "guide.md", sha256: "old", id: "GAP-test", count: 1 }],
      ).length,
      1,
    );
    assert.deepEqual(compareBaseline([], []), []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
