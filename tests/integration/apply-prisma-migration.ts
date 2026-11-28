import { readFile } from "node:fs/promises";
import type { Client } from "pg";
import profile from "../../prisma/seed-data/profile.json";
import projects from "../../prisma/seed-data/projects.json";
import caseStudies from "../../prisma/seed-data/project-case-studies.json";
import experience from "../../prisma/seed-data/experience.json";
import services from "../../prisma/seed-data/services.json";

export const portfolioSeedFixture = { profile, projects, caseStudies, experience, services };

export async function applyPrismaMigration(database: Client, directory: string) {
  const sql = await readFile(`prisma/migrations/${directory}/migration.sql`, "utf8");

  await database.query(sql);
}
