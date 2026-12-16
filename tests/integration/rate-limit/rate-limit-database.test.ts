import { assertDisposableTarget } from "../disposable-target";
import { applyPrismaMigration } from "../apply-prisma-migration";
import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { Client } from "pg";
import { PrismaClient } from "@/generated/prisma/client";
import { RateLimitRepository } from "@/modules/rate-limit/repository";

import { assertRateLimitTableAccess } from "./rate-limit-access";
import { assertRateLimitConsumption } from "./rate-limit-consumption";

const adminConnectionUrl = process.env.PORTFOLIO_TEST_DATABASE_URL;

test(
  "rate-limit migration, transaction semantics, concurrency, and private-table posture work on PostgreSQL",
  { skip: !adminConnectionUrl, timeout: 180_000 },
  async () => {
    await assertDisposableTarget(adminConnectionUrl);
    const databaseName = `rate_limit_test_${randomUUID().replaceAll("-", "")}`;

    const adminUrl = new URL(adminConnectionUrl!);

    const databaseUrl = new URL(adminConnectionUrl!);

    databaseUrl.pathname = `/${databaseName}`;

    const admin = new Client({ connectionString: adminUrl.toString() });

    let database: Client | undefined;

    let primaryPrisma: PrismaClient | undefined;

    let concurrentPrisma: PrismaClient | undefined;

    await admin.connect();
    await admin.query(`CREATE DATABASE "${databaseName}"`);

    try {
      database = new Client({ connectionString: databaseUrl.toString() });
      await database.connect();

      const migrationDirectories = (await readdir(resolve(process.cwd(), "prisma/migrations")))
        .filter((directory) => /^\d+_/.test(directory))
        .sort();

      for (const directory of migrationDirectories) {
        await applyPrismaMigration(database, directory);
      }

      await assertRateLimitTableAccess(database);

      primaryPrisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString: databaseUrl.toString() }),
      });
      concurrentPrisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString: databaseUrl.toString() }),
      });

      const rateLimits = new RateLimitRepository(primaryPrisma);

      const concurrentRateLimits = new RateLimitRepository(concurrentPrisma);

      await assertRateLimitConsumption(database, rateLimits, concurrentRateLimits);
    } finally {
      await primaryPrisma?.$disconnect();
      await concurrentPrisma?.$disconnect();
      await database?.end();
      await admin.query(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1`,
        [databaseName],
      );
      await admin.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
      await admin.end();
    }
  },
);
