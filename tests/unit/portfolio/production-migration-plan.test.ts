import assert from "node:assert/strict";
import test from "node:test";
import {
  deferredPortfolioRetirementMigration,
  outreachToolkitProductionMigration,
  planOutreachToolkitMigration,
} from "@/infrastructure/database/production-migrations";

const retained = "20261201000000_retained";

const toolkit = outreachToolkitProductionMigration;

const retirement = deferredPortfolioRetirementMigration;

const migrations = [retained, retirement, toolkit];

const prior = [{ migrationName: retained, finished: true, rolledBack: false }];

test("the production rollout applies the toolkit migration and defers only the named retirement", () => {
  assert.deepEqual(planOutreachToolkitMigration(migrations, prior), {
    applyToolkit: true,
    deferRetirement: true,
  });
  assert.deepEqual(
    planOutreachToolkitMigration(migrations, [
      ...prior,
      { migrationName: toolkit, finished: true, rolledBack: false },
    ]),
    { applyToolkit: false, deferRetirement: true },
  );
  assert.deepEqual(
    planOutreachToolkitMigration(migrations, [
      ...prior,
      { migrationName: retirement, finished: true, rolledBack: false },
      { migrationName: toolkit, finished: false, rolledBack: true },
    ]),
    { applyToolkit: true, deferRetirement: false },
  );
});

test("the production rollout guard rejects other pending, failed and unknown migrations", () => {
  assert.throws(
    () => planOutreachToolkitMigration([...migrations, "other"], prior),
    /other pending migrations/,
  );
  assert.throws(
    () =>
      planOutreachToolkitMigration(migrations, [
        ...prior,
        { migrationName: toolkit, finished: false, rolledBack: false },
      ]),
    /history do not match/,
  );
  assert.throws(
    () =>
      planOutreachToolkitMigration(migrations, [
        ...prior,
        { migrationName: "unknown", finished: false, rolledBack: true },
      ]),
    /history do not match/,
  );
});
