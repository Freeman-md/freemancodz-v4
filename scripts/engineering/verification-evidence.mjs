import { expectedImage, passingCounts, record, stageDefinitions } from "./verification-report.mjs";

export { identityCandidate, outsideReportPath, sourceIdentity } from "./verification-inputs.mjs";
export { cleanEnvironment, runProcess } from "./verification-process.mjs";
export {
  completeReport,
  executeStage,
  expectedImage,
  newReport,
  passingCounts,
  stageDefinitions,
} from "./verification-report.mjs";

function canonicalTimestamp(value) {
  return (
    typeof value === "string" &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  );
}

function validRuntime(runtime) {
  if (
    !record(runtime) ||
    typeof runtime.node !== "string" ||
    typeof runtime.platform !== "string" ||
    typeof runtime.arch !== "string"
  ) {
    return false;
  }

  const version = /^v22\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(runtime.node);

  // Preserve the README's Node 22.13+ requirement and nonempty scalar producer identifiers.
  return (
    version !== null &&
    Number.isSafeInteger(Number(version[1])) &&
    Number(version[1]) >= 13 &&
    Number.isSafeInteger(Number(version[2])) &&
    /^[a-z][a-z0-9]*$/.test(runtime.platform) &&
    /^[a-z][a-z0-9]*$/.test(runtime.arch)
  );
}

export function validateEvidence(report, expectedKind, identity) {
  const definitions = stageDefinitions[expectedKind];

  if (
    !definitions ||
    !record(report) ||
    report?.version !== 1 ||
    report.kind !== expectedKind ||
    report.overall !== "PASS" ||
    report.error !== null ||
    !Array.isArray(report.stages) ||
    report.stages.length !== definitions.length
  ) {
    throw new Error("Evidence is malformed, incomplete or not PASS.");
  }

  if (
    !canonicalTimestamp(report.startedAt) ||
    !canonicalTimestamp(report.finishedAt) ||
    Date.parse(report.finishedAt) < Date.parse(report.startedAt) ||
    !validRuntime(report.runtime)
  ) {
    throw new Error("Missing or invalid evidence execution context.");
  }

  if (JSON.stringify(report.identity) !== JSON.stringify(identity)) {
    throw new Error("Evidence does not match the current revision and safe worktree inputs.");
  }

  if (
    !record(report.fixture) ||
    typeof report.fixture.id !== "string" ||
    !/^freemancodz_fixture_[a-f0-9]{24}$/.test(report.fixture.id) ||
    report.fixture.major !== 15 ||
    !Number.isSafeInteger(report.fixture.migrations) ||
    report.fixture.migrations < 1 ||
    report.fixture.migrations !== identity.migrationCount ||
    report.fixture.cleanup !== "PASS" ||
    report.fixture.image !== expectedImage
  ) {
    throw new Error("Missing verified disposable fixture identity or cleanup.");
  }

  definitions.forEach(([id, command, tests], index) => {
    const stage = report.stages[index];

    if (
      !record(stage) ||
      stage.id !== id ||
      stage.command !== command ||
      stage.status !== "PASS" ||
      stage.exitCode !== 0 ||
      stage.reason !== null ||
      (tests ? !passingCounts(stage.counts) : stage.counts !== null)
    ) {
      throw new Error(`Required evidence stage is invalid: ${id}.`);
    }
  });

  return true;
}
