import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  physicalLines,
  sizeCandidate,
  scanFileSizes,
} from "../../scripts/engineering/file-size.mjs";

test("physical lines include blank lines and comments for either newline convention", () => {
  assert.equal(physicalLines(""), 0);
  assert.equal(physicalLines("\n"), 1);
  assert.equal(physicalLines("// Hello\r\n\r\nnewLine();"), 3);
  assert.equal(physicalLines("// Hello\n\nnewLine();\n"), 3);
  assert.equal(physicalLines("first\rsecond\r"), 2);
});

test("the file ceiling applies to authored code and executable definitions", () => {
  for (const file of [
    "src/app/page.tsx",
    "src/app/theme.css",
    "prisma/schema.prisma",
    "prisma/report.sql",
    "prisma/migrations/0001_example/verify.sh",
    "scripts/check.sh",
    ".githooks/pre-commit",
    ".github/workflows/quality.yml",
  ]) {
    assert.equal(sizeCandidate(file), true, file);
  }

  for (const file of [
    "src/generated/prisma/client.ts",
    ".next/types/route.ts",
    "package-lock.json",
    "supabase/config.toml",
    "prisma/seed-data/projects.json",
    "prisma/migrations/0001_example/migration.sql",
    "scripts/.env.local",
    "scripts/internal-credentials.ts",
  ]) {
    assert.equal(sizeCandidate(file), false, file);
  }
});

test("source checks pass at 200 lines and fail on untracked code at 201 without following sensitive paths", (t) => {
  const root = mkdtempSync(join(tmpdir(), "engineering-size-"));

  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet"], { cwd: root });
  const write = (file, content) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), content);
  };

  write("tsconfig.json", '{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}');
  write("scripts/engineering/baseline.json", '{"source":[],"format":[]}');
  write("src/modules/example/service.ts", "// Line\n".repeat(200));
  write("prisma/migrations/0001_example/migration.sql", "-- Applied history\n".repeat(201));
  symlinkSync("missing", join(root, "scripts/internal-credentials.ts"));
  const script = fileURLToPath(new URL("../../scripts/engineering/check.mjs", import.meta.url));

  const run = () =>
    spawnSync(process.execPath, [script, "source"], { cwd: root, encoding: "utf8" });

  const pass = run();

  assert.equal(pass.status, 0, pass.stderr);
  assert.match(pass.stdout, /File size: PASS.*longest 200 lines/);

  write("src/app/theme.css", "\n".repeat(201));
  const failure = run();

  assert.equal(failure.status, 1, failure.stdout + failure.stderr);
  assert.match(failure.stderr, /STD-009 src\/app\/theme\.css: 201 lines/);
  assert.equal(scanFileSizes(root).overLimit.length, 1);
});
