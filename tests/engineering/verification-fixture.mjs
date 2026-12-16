import {
  completeReport,
  expectedImage,
  newReport,
  stageDefinitions,
} from "../../scripts/engineering/verification-evidence.mjs";

export const identity = {
  revision: "a".repeat(40),
  digest: "b".repeat(64),
  files: [{ path: "package.json", sha256: "c".repeat(64) }],
  migrationCount: 23,
};

export const counts = { tests: 3, pass: 3, fail: 0, skipped: 0, cancelled: 0 };

export function completeFixture(kind = "quality") {
  const report = newReport(kind, identity);

  report.fixture = {
    id: `freemancodz_fixture_${"a".repeat(24)}`,
    image: expectedImage,
    major: 15,
    migrations: 23,
    cleanup: "PASS",
  };
  report.stages.forEach((stage, index) =>
    Object.assign(stage, {
      status: "PASS",
      exitCode: 0,
      reason: null,
      counts: stageDefinitions[kind][index][2] ? { ...counts } : null,
    }),
  );
  completeReport(report);

  return report;
}
