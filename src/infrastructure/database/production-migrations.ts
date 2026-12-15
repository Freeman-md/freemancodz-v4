import "server-only";
import { copyFile, mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Client } from "pg";
import { PortfolioTargetError } from "../config/portfolio-database";

export const outreachToolkitProductionMigration =
  "20261215090000_add_outreach_toolkit_registrations";

export const deferredPortfolioRetirementMigration = "20261127120000_remove_portfolio_assistant";

type MigrationRecord = { migrationName: string; finished: boolean; rolledBack: boolean };

export function planOutreachToolkitMigration(
  migrations: readonly string[],
  records: readonly MigrationRecord[],
) {
  const available = new Set(migrations);

  if (
    !available.has(outreachToolkitProductionMigration) ||
    !available.has(deferredPortfolioRetirementMigration) ||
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

  if (
    pending.some(
      (name) =>
        name !== outreachToolkitProductionMigration &&
        name !== deferredPortfolioRetirementMigration,
    )
  ) {
    throw new PortfolioTargetError(
      "Production has other pending migrations. Review the Prisma history before publishing.",
    );
  }

  return {
    applyToolkit: pending.includes(outreachToolkitProductionMigration),
    deferRetirement: pending.includes(deferredPortfolioRetirementMigration),
  };
}

async function readMigrationDirectories() {
  const entries = await readdir(resolve("prisma", "migrations"), { withFileTypes: true });

  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

export async function checkOutreachToolkitProductionMigration(connection: string) {
  const migrations = await readMigrationDirectories();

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

  return planOutreachToolkitMigration(migrations, history);
}

export async function deployWithRetirementDeferred(deploy: (configPath: string) => void) {
  const source = resolve("prisma", "migrations");

  const migrations = (await readMigrationDirectories()).filter(
    (name) => name !== deferredPortfolioRetirementMigration,
  );

  const directory = await mkdtemp(join(tmpdir(), "portfolio-prisma-release-"));

  const scoped = join(directory, "migrations");

  try {
    await mkdir(scoped);
    await copyFile(join(source, "migration_lock.toml"), join(scoped, "migration_lock.toml"));
    await Promise.all(
      migrations.map(async (name) => {
        const target = join(scoped, name);

        await mkdir(target);
        await copyFile(join(source, name, "migration.sql"), join(target, "migration.sql"));
      }),
    );

    const configPath = join(directory, "prisma.config.mjs");

    const paths = {
      schema: resolve("prisma", "schema.prisma"),
      migrations: { path: scoped },
    };

    await writeFile(
      configPath,
      `export default { ...${JSON.stringify(paths)}, datasource: { url: process.env.DATABASE_URL } };\n`,
    );
    deploy(configPath);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
