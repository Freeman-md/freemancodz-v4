import assert from "node:assert/strict";
import { mkdtemp, realpath, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  identityCandidate,
  outsideReportPath,
} from "../../scripts/engineering/verification-evidence.mjs";

test("identity selection excludes secret names and arbitrary root configuration before reads", () => {
  for (const file of [
    ".env",
    ".env.local",
    ".env.example",
    ".npmrc",
    ".netrc",
    ".git-credentials",
    "arbitrary-config",
    "public/client.pem",
    "public/client.crt",
    "src/credentials.ts",
    "src/generated/prisma/client.ts",
    "docs/engineering/setup/evidence/result.json",
  ]) {
    assert.equal(identityCandidate(file), false, file);
  }

  for (const file of [
    "package-lock.json",
    "AGENTS.md",
    "src/modules/workflow/service.ts",
    "prisma/migrations/123_example/migration.sql",
    "public/images/logo.svg",
    "docs/architecture/ARCHITECTURE.md",
    ".github/workflows/quality.yml",
    ".githooks/pre-commit",
  ]) {
    assert.equal(identityCandidate(file), true, file);
  }
});

test("receipt path rejects in-tree ..prefix and final symlinks without reading targets", async () => {
  const temporary = await mkdtemp(join(tmpdir(), "freemancodz-evidence-test-"));

  try {
    assert.throws(
      () => outsideReportPath(process.cwd(), join(process.cwd(), "..evidence")),
      /outside/,
    );
    const link = join(temporary, "receipt.json");

    await symlink(join(temporary, "never-created-target"), link);
    assert.throws(() => outsideReportPath(process.cwd(), link), /symlinks/);
    assert.equal(
      outsideReportPath(process.cwd(), join(temporary, "valid.json")),
      join(await realpath(temporary), "valid.json"),
    );
  } finally {
    await rm(temporary, { recursive: true });
  }
});
