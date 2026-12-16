import { readdir } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { Client } from "pg";
import { applyPrismaMigration, portfolioSeedFixture } from "./apply-prisma-migration";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPortfolioSeedRepository } from "@/modules/portfolio/repositories/portfolio-seed.repository";
import { PortfolioSeedService } from "@/modules/portfolio/seed.service";

export async function startFixtureDatabase(connection: string, id: string) {
  let ready = false;

  for (let attempt = 0; attempt < 100; attempt++) {
    const client = new Client({ connectionString: connection, connectionTimeoutMillis: 500 });

    try {
      await client.connect();
      await client.query("SELECT 1");
      ready = true;
    } catch {
      /* Startup is bounded below; no raw driver errors are logged. */
    } finally {
      await client.end().catch(() => undefined);
    }

    if (ready) {
      break;
    }

    await delay(200);
  }

  if (!ready) {
    throw new Error("Disposable PostgreSQL did not become ready.");
  }

  const admin = new Client({
    connectionString: connection,
    connectionTimeoutMillis: 1000,
    query_timeout: 2000,
  });

  await admin.connect();
  try {
    const { rows } = await admin.query<{ version: string; fixture: string }>(
      "SELECT current_setting('server_version_num') AS version, current_setting('freemancodz.fixture_id') AS fixture",
    );

    if (!rows[0]?.version.startsWith("15") || rows[0].fixture !== id) {
      throw new Error("Unexpected fixture database identity/version.");
    }

    await admin.query(
      "CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;",
    );
  } finally {
    await admin.end();
  }
}

export async function prepareFixtureDatabase(connection: string) {
  const database = new Client({ connectionString: connection });

  await database.connect();
  const migrations = (await readdir("prisma/migrations"))
    .filter((name) => /^\d+_/.test(name))
    .sort();

  try {
    for (const migration of migrations) {
      await applyPrismaMigration(database, migration);
    }
  } finally {
    await database.end();
  }

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: connection }) });

  try {
    await new PortfolioSeedService(new PrismaPortfolioSeedRepository(prisma)).run(
      portfolioSeedFixture,
      true,
    );
  } finally {
    await prisma.$disconnect();
  }

  return migrations.length;
}
