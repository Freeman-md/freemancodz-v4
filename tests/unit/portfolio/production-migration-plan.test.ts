import assert from "node:assert/strict";
import test from "node:test";
import {
  outreachToolkitProductionMigration,
  shouldApplyOutreachToolkitMigration,
} from "@/infrastructure/database/production-migrations";

const retained = "20261201000000_retained";

const toolkit = outreachToolkitProductionMigration;

const prior = [{ migrationName: retained, finished: true, rolledBack: false }];

test("a production rollout applies only the outstanding toolkit migration", () => {
  assert.equal(
    shouldApplyOutreachToolkitMigration(
      [retained, toolkit],
      [...prior, { migrationName: toolkit, finished: false, rolledBack: true }],
    ),
    true,
  );
  assert.equal(
    shouldApplyOutreachToolkitMigration(
      [retained, toolkit],
      [...prior, { migrationName: toolkit, finished: true, rolledBack: false }],
    ),
    false,
  );
});

test("the production rollout guard rejects extra pending, failed and unknown migrations", () => {
  assert.throws(
    () => shouldApplyOutreachToolkitMigration([retained, toolkit, "other"], prior),
    /other pending migrations/,
  );
  assert.throws(
    () =>
      shouldApplyOutreachToolkitMigration(
        [retained, toolkit],
        [...prior, { migrationName: toolkit, finished: false, rolledBack: false }],
      ),
    /history do not match/,
  );
  assert.throws(
    () =>
      shouldApplyOutreachToolkitMigration(
        [retained, toolkit],
        [...prior, { migrationName: "unknown", finished: false, rolledBack: true }],
      ),
    /history do not match/,
  );
});
