import assert from "node:assert/strict";
import test from "node:test";
import {
  expectedImage,
  passingCounts,
  validateEvidence,
} from "../../scripts/engineering/verification-evidence.mjs";
import { completeFixture, counts, identity } from "./verification-fixture.mjs";

test("evidence accepts complete matching quality and acceptance and rejects malformed required stages", () => {
  for (const kind of ["quality", "acceptance"]) {
    assert.equal(validateEvidence(completeFixture(kind), kind, identity), true);
  }

  for (const mutate of [
    (r) => {
      r.version = 2;
    },
    (r) => {
      r.stages.pop();
    },
    (r) => {
      r.stages.push(r.stages[0]);
    },
    (r) => {
      r.stages[1] = r.stages[0];
    },
    (r) => {
      r.stages[0].status = "NOT RUN";
    },
    (r) => {
      r.stages[0].command = "true";
    },
    (r) => {
      r.stages[0].exitCode = "0";
    },
    (r) => {
      r.finishedAt = null;
    },
    (r) => {
      r.fixture.cleanup = "NOT RUN";
    },
    (r) => {
      r.fixture.image = expectedImage.replace("94aee", "00000");
    },
    (r) => {
      r.fixture.migrations = "23";
    },
    (r) => {
      r.fixture.migrations = 22;
    },
  ]) {
    const report = completeFixture();

    mutate(report);
    assert.throws(() => validateEvidence(report, "quality", identity));
  }
});

test("evidence rejects stale revision, changed content and missing or skipped test counts", () => {
  for (const changed of [
    { ...identity, revision: "d".repeat(40) },
    { ...identity, digest: "e".repeat(64) },
  ]) {
    assert.throws(() => validateEvidence(completeFixture(), "quality", changed), /does not match/);
  }

  for (const invalid of [
    null,
    { ...counts, tests: 0, pass: 0 },
    { ...counts, pass: 2 },
    { ...counts, skipped: 1 },
    { ...counts, cancelled: 1 },
    { ...counts, fail: 1 },
  ]) {
    assert.ok(!passingCounts(invalid));
    const report = completeFixture();

    report.stages.find((s) => s.id === "unit").counts = invalid;
    assert.throws(() => validateEvidence(report, "quality", identity));
  }
});

test("R14-01 evidence rejects coerced runtime and fixture metadata while preserving producer values", () => {
  for (const runtime of [
    { node: "v22.13.0", platform: "linux", arch: "x64" },
    { node: "v22.17.0", platform: "darwin", arch: "arm64" },
  ]) {
    const report = completeFixture();

    report.runtime = runtime;
    assert.equal(validateEvidence(report, "quality", identity), true);
  }

  for (const mutate of [
    (r) => {
      r.runtime = { node: { invalid: true }, platform: 42, arch: ["arm64"] };
    },
    (r) => {
      r.runtime = [];
    },
    (r) => {
      r.runtime.node = ["v22.17.0"];
    },
    (r) => {
      r.runtime.node = "v26.5.0";
    },
    (r) => {
      r.runtime.node = "v22.12.0";
    },
    (r) => {
      r.runtime.node = "v22.013.0";
    },
    (r) => {
      r.runtime.platform = {};
    },
    (r) => {
      r.runtime.platform = "linux darwin";
    },
    (r) => {
      r.runtime.arch = ["arm64"];
    },
    (r) => {
      r.runtime.arch = "";
    },
    (r) => {
      r.fixture.id = [r.fixture.id];
    },
    (r) => {
      r.fixture = [];
    },
    (r) => {
      r.stages[0] = null;
    },
    (r) => {
      r.stages[0] = [];
    },
  ]) {
    const report = completeFixture();

    mutate(report);
    assert.throws(() => validateEvidence(report, "quality", identity));
  }
});

test("R14-01 evidence requires ordered canonical ISO timestamp strings", () => {
  const valid = completeFixture();

  valid.startedAt = "2026-11-13T10:00:00.000Z";
  valid.finishedAt = "2026-11-13T10:00:00.001Z";
  assert.equal(validateEvidence(valid, "quality", identity), true);
  for (const [start, end] of [
    [0, 1],
    [[valid.startedAt], valid.finishedAt],
    [valid.startedAt, { invalid: true }],
    ["2026-11-13", valid.finishedAt],
    ["2026-11-13T10:00:00+00:00", valid.finishedAt],
    ["2026-02-31T10:00:00.000Z", valid.finishedAt],
    [valid.finishedAt, valid.startedAt],
  ]) {
    const report = completeFixture();

    report.startedAt = start;
    report.finishedAt = end;
    assert.throws(() => validateEvidence(report, "quality", identity), /execution context/);
  }
});
