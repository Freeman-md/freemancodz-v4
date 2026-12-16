import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { seedPortfolioSchema } from "@/modules/portfolio/data/portfolio.schema";
import { assertDisposableTarget } from "../disposable-target";
import { portfolioSeedFixture } from "../apply-prisma-migration";

const target = process.env.PORTFOLIO_TEST_DATABASE_URL;

export const baseline = seedPortfolioSchema.parse(portfolioSeedFixture);

export const retirement = "20261127120000_remove_portfolio_assistant";

export async function withDatabase(
  verify: (sql: Client, prisma: PrismaClient, url: URL) => Promise<void>,
) {
  assert.ok(
    target,
    "Set PORTFOLIO_TEST_DATABASE_URL to a disposable PostgreSQL server with pgvector.",
  );
  await assertDisposableTarget(target);
  const admin = new Client({ connectionString: target });

  const name = `m24_test_${randomUUID().replaceAll("-", "")}`;

  const url = new URL(target);

  url.pathname = `/${name}`;
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE "${name}"`);
    const sql = new Client({ connectionString: url.href });

    const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.href }) });

    try {
      await sql.connect();
      await verify(sql, prisma, url);
    } finally {
      await prisma.$disconnect();
      await sql.end();
      await admin.query(`DROP DATABASE "${name}"`);
    }
  } finally {
    await admin.end();
  }
}

export async function migrationsInOrder() {
  return (await readdir("prisma/migrations")).filter((entry) => /^\d+_/.test(entry)).sort();
}
