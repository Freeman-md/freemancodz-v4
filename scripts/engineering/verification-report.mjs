export const expectedImage =
  "pgvector/pgvector:0.8.1-pg15@sha256:94aee7e88f98125114657cab98e28c5dfa8dd517a6bf83fd98b503439f1e3de6";

export const stageDefinitions = {
  quality: [
    ["prerequisites", "Node/dependency/Docker image preflight"],
    ["prisma-validate", "npm run prisma:validate"],
    ["prisma-generate", "npm run prisma:generate"],
    ["architecture", "npm run check:architecture"],
    ["format", "npm run check:format"],
    ["lint", "npm run lint"],
    ["types", "npm run typecheck -- --incremental false"],
    ["harness", "Load the existing TSX database and staged-build helpers"],
    ["unit", "npm run test:unit", true],
    ["tooling", "npm run test:engineering", true],
    ["database-fixture", "withDisposablePostgres: provision and verify owned PostgreSQL 15"],
    ["migrations", "DisposableFixture.prepare: committed migrations and fixture seed"],
    [
      "database",
      "runDatabaseSuite: explicit TAP integration suites and unsafe-target control",
      true,
    ],
    [
      "production-build",
      "runStagedPortfolio(build-only): stage production; prisma generate; next build --webpack",
    ],
    ["fixture-cleanup", "withDisposablePostgres: verify owned container and volume removed"],
    ["snapshot", "Verify HEAD and safe worktree inputs unchanged"],
  ],
  acceptance: [
    ["prerequisites", "Node/dependency/generated-client/Docker preflight"],
    ["harness", "Load the existing TSX database and staged-build helpers"],
    ["browser-prerequisites", "Matching installed Playwright Chromium/WebKit engines"],
    ["database-fixture", "withDisposablePostgres: provision and verify owned PostgreSQL 15"],
    ["migrations", "DisposableFixture.prepare: committed migrations and fixture seed"],
    [
      "browser",
      "runStagedPortfolio(browser-only): stage portfolio; prisma generate; next build --webpack; Chromium/WebKit portfolio and retired-route TAP",
      true,
    ],
    ["fixture-cleanup", "withDisposablePostgres: verify owned container and volume removed"],
    ["snapshot", "Verify HEAD and safe worktree inputs unchanged"],
  ],
};

export function passingCounts(counts) {
  return (
    record(counts) &&
    Object.keys(counts).sort().join(",") === "cancelled,fail,pass,skipped,tests" &&
    Object.values(counts).every((n) => Number.isSafeInteger(n) && n >= 0) &&
    counts.tests > 0 &&
    counts.pass === counts.tests &&
    counts.fail === 0 &&
    counts.skipped === 0 &&
    counts.cancelled === 0
  );
}

export function record(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function newReport(kind, identity) {
  if (!stageDefinitions[kind]) {
    throw new Error("Unknown verification kind.");
  }

  return {
    version: 1,
    kind,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    runtime: { node: process.version, platform: process.platform, arch: process.arch },
    identity,
    fixture: null,
    stages: stageDefinitions[kind].map(([id, command]) => ({
      id,
      command,
      status: "NOT RUN",
      exitCode: null,
      counts: null,
      reason: "Not executed.",
    })),
    overall: "BLOCKED",
    error: null,
  };
}

export async function executeStage(report, id, action, { blocked = false, tap } = {}) {
  const stage = report.stages.find((entry) => entry.id === id);

  if (!stage || stage.status !== "NOT RUN") {
    throw new Error("Unknown or repeated verification stage.");
  }

  console.log(`[${id}] ${stage.command}`);
  try {
    const result = await action();

    stage.exitCode = result.code;
    if (result.output) {
      process.stdout.write(result.output);
    }

    if (result.code !== 0) {
      throw new Error("Command returned nonzero; see safe diagnostics above.");
    }

    stage.counts = result.counts ?? (tap ? tap(result.output) : null);
    if (
      stageDefinitions[report.kind].find(([name]) => name === id)[2] &&
      !passingCounts(stage.counts)
    ) {
      throw new Error("Required tests have missing, zero, failed, skipped or cancelled counts.");
    }

    stage.status = "PASS";
    stage.reason = null;
  } catch (error) {
    if (Number.isInteger(error.exitCode)) {
      stage.exitCode = error.exitCode;
    }

    stage.status = blocked ? "BLOCKED" : "FAIL";
    stage.reason = error.message;
  }

  console.log(
    `[${id}] ${stage.status}${stage.exitCode === null ? "" : ` (exit ${stage.exitCode})`}${stage.reason ? `: ${stage.reason}` : ""}`,
  );

  return stage.status === "PASS";
}

export function completeReport(report) {
  report.finishedAt = new Date().toISOString();
  report.overall = report.error
    ? "FAIL"
    : report.stages.every((stage) => stage.status === "PASS")
      ? "PASS"
      : report.stages.some((stage) => stage.status === "FAIL")
        ? "FAIL"
        : "BLOCKED";

  return report.overall === "PASS" ? 0 : 1;
}
