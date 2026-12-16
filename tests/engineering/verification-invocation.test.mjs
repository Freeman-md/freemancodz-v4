import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  cleanEnvironment,
  completeReport,
  executeStage,
  newReport,
  runProcess,
  validateEvidence,
} from "../../scripts/engineering/verification-evidence.mjs";
import { completeFixture, identity } from "./verification-fixture.mjs";

test("a real required child failure preserves exit 7 and produces nonzero overall result", async () => {
  const report = completeFixture();

  Object.assign(
    report.stages.find((s) => s.id === "lint"),
    { status: "NOT RUN", exitCode: null },
  );
  assert.equal(
    await executeStage(report, "lint", () =>
      runProcess(process.execPath, [
        "-e",
        "process.stderr.write('controlled required-stage failure\\n'); process.exit(7)",
      ]),
    ),
    false,
  );
  assert.equal(report.stages.find((s) => s.id === "lint").exitCode, 7);
  assert.equal(completeReport(report), 1);
  assert.equal(report.overall, "FAIL");
});

test("missing and incomplete required checks cannot become overall PASS", async () => {
  const report = newReport("quality", identity);

  await executeStage(
    report,
    "prerequisites",
    async () => {
      throw new Error("Docker unavailable.");
    },
    { blocked: true },
  );
  assert.equal(completeReport(report), 1);
  assert.equal(report.overall, "BLOCKED");
  assert.throws(() => validateEvidence(report, "quality", identity));
  const unexpected = completeFixture();

  unexpected.error = "Unexpected harness error.";
  assert.equal(completeReport(unexpected), 1);
  assert.equal(unexpected.overall, "FAIL");
});

test("supported delayed TSX loading exposes both existing runners without starting services", async () => {
  const result = await runProcess(process.execPath, [
    "--conditions=react-server",
    "--input-type=module",
    "-e",
    `await import('tsx');
     const imported = await import('./tests/integration/disposable-postgres.ts');
     const helpers = imported.default ?? imported;
     const db = await import('./tests/integration/run-database.mjs');
     const browser = await import('./tests/e2e/run-portfolio.mjs');
     if (typeof helpers.withDisposablePostgres !== 'function' || typeof db.runDatabaseSuite !== 'function' || typeof browser.runStagedPortfolio !== 'function') process.exit(1);`,
  ]);

  assert.equal(result.code, 0, result.output);
});

test("an isolated orchestration process exits nonzero for a deliberately failed required child", async () => {
  const result = await runProcess(process.execPath, [
    "--input-type=module",
    "-e",
    `
    import { newReport, executeStage, completeReport, runProcess } from './scripts/engineering/verification-evidence.mjs';
    const report = newReport('quality', ${JSON.stringify(identity)});
    await executeStage(report, 'lint', () => runProcess(process.execPath, ['-e', 'process.exit(7)']));
    process.exitCode = completeReport(report);
    console.log('CONTROLLED OVERALL: ' + report.overall);
  `,
  ]);

  assert.equal(result.code, 1);
  assert.match(result.output, /\[lint\] FAIL \(exit 7\)/);
  assert.match(result.output, /CONTROLLED OVERALL: FAIL/);
});

test("canonical CLI records missing Docker as BLOCKED and leaves database stages NOT RUN", async () => {
  const temporary = await mkdtemp(join(tmpdir(), "freemancodz-no-docker-"));

  try {
    const reportPath = join(temporary, "quality.json");

    const result = await runProcess(
      process.execPath,
      [
        "--conditions=react-server",
        "scripts/engineering/verify.mjs",
        "quality",
        "--report",
        reportPath,
      ],
      { env: { ...cleanEnvironment(), PATH: temporary } },
    );

    assert.equal(result.code, 1);
    // Git is also required to establish the snapshot; make it available without Docker.
    if (!result.output.includes("Evidence:")) {
      const { execFileSync } = await import("node:child_process");

      const git = execFileSync("which", ["git"], { encoding: "utf8" }).trim();

      await symlink(git, join(temporary, "git"));
      const retry = await runProcess(
        process.execPath,
        [
          "--conditions=react-server",
          "scripts/engineering/verify.mjs",
          "quality",
          "--report",
          reportPath,
        ],
        { env: { ...cleanEnvironment(), PATH: temporary } },
      );

      assert.equal(retry.code, 1);
      assert.match(retry.output, /prerequisites: BLOCKED/);
    }

    const report = JSON.parse(await readFile(reportPath, "utf8"));

    assert.equal(report.overall, "BLOCKED");
    assert.equal(report.stages.find((s) => s.id === "database").status, "NOT RUN");
  } finally {
    await rm(temporary, { recursive: true });
  }
});
