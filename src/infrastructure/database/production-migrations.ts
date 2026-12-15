import "server-only";
import { readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { Client } from "pg";
import { PortfolioTargetError } from "../config/portfolio-database";

export const outreachToolkitProductionMigration =
  "20261215090000_add_outreach_toolkit_registrations";

type MigrationRecord = { migrationName: string; finished: boolean; rolledBack: boolean };

export function shouldApplyOutreachToolkitMigration(
  migrations: readonly string[],
  records: readonly MigrationRecord[],
) {
  const available = new Set(migrations);

  if (
    !available.has(outreachToolkitProductionMigration) ||
    records.some(
      ({ migrationName, finished, rolledBack }) =>
        !available.has(migrationName) || (!finished && !rolledBack),
    )
  ) {
    throw new PortfolioTargetError("The workspace and production migration history do not match.");
  }

  const applied = new Set(
    records.filter(({ rolledBack }) => !rolledBack).map(({ migrationName }) => migrationName),
  );

  const pending = migrations.filter((name) => !applied.has(name));

  if (pending.length === 0) {
    return false;
  }

  if (pending.length === 1 && pending[0] === outreachToolkitProductionMigration) {
    return true;
  }

  throw new PortfolioTargetError(
    "Production has other pending migrations. Review the Prisma history before publishing.",
  );
}

export async function checkOutreachToolkitProductionMigration(connection: string) {
  const entries = await readdir(resolve("prisma", "migrations"), { withFileTypes: true });

  const migrations = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);

  const client = new Client({
    connectionString: connection,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 5_000,
  });

  let history: MigrationRecord[];

  try {
    await client.connect();
    const result = await client.query<MigrationRecord>(
      'SELECT migration_name AS "migrationName", finished_at IS NOT NULL AS finished, rolled_back_at IS NOT NULL AS "rolledBack" FROM public._prisma_migrations',
    );

    history = result.rows;
  } catch {
    throw new PortfolioTargetError("The production Prisma migration history could not be read.");
  } finally {
    await client.end();
  }

  return shouldApplyOutreachToolkitMigration(migrations, history);
}
