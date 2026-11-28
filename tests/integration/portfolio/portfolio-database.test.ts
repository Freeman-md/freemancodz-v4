import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import test from "node:test";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPublicPortfolioRepository } from "@/modules/portfolio/repositories/public-portfolio.repository";
import { PublicPortfolioService } from "@/modules/portfolio/services/public-portfolio.service";
import { PrismaPortfolioSeedRepository } from "@/modules/portfolio/repositories/portfolio-seed.repository";
import { PortfolioSeedService } from "@/modules/portfolio/seed.service";
import { seedPortfolioSchema } from "@/modules/portfolio/data/portfolio.schema";
import { assertDisposableTarget } from "../disposable-target";
import { applyPrismaMigration, portfolioSeedFixture } from "../apply-prisma-migration";

const target = process.env.PORTFOLIO_TEST_DATABASE_URL;

const baseline = seedPortfolioSchema.parse(portfolioSeedFixture);

const retirement = "20261127120000_remove_portfolio_assistant";

async function withDatabase(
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

async function migrationsInOrder() {
  return (await readdir("prisma/migrations")).filter((entry) => /^\d+_/.test(entry)).sort();
}

test(
  "fresh migration replay and additive seed preserve the public portfolio",
  { timeout: 120_000 },
  async () => {
    await withDatabase(async (sql, prisma) => {
      for (const migration of await migrationsInOrder()) {
        await applyPrismaMigration(sql, migration);
      }

      const seed = new PortfolioSeedService(new PrismaPortfolioSeedRepository(prisma));

      const site = new PublicPortfolioService(new PrismaPublicPortfolioRepository(prisma));

      await assert.rejects(site.getHomepage(), /Portfolio content is incomplete/);
      const preview = await seed.run(baseline, false);

      assert.ok(preview.length > 0 && preview.every(({ change }) => change === "insert"));
      assert.equal(await prisma.project.count(), 0);
      assert.deepEqual(await seed.run(baseline, true), preview);
      assert.ok((await seed.run(baseline, true)).every(({ change }) => change === "skip"));
      assert.equal(await prisma.project.count(), 8);
      assert.equal(await site.findProject("portfolio-assistant"), null);
      assert.equal(await site.findProject("missing"), null);
      const home = await site.getHomepage();

      assert.equal(home.profile.name, "Freeman Madudili");
      assert.equal(home.featured.length, 3);
      assert.equal(home.experience.length, 4);
      assert.equal(home.services.length, 2);

      // Missing seed entries remain published. Retirement must therefore use a migration.
      await seed.run(
        { ...baseline, projects: [], caseStudies: [], experience: [], services: [] },
        true,
      );
      assert.equal(await prisma.project.count(), 8);
      await sql.query(
        "ALTER TABLE portfolio_project_case_studies ADD CHECK (outcome <> 'fixture rejects')",
      );
      await assert.rejects(
        seed.run(
          {
            ...baseline,
            profile: { ...baseline.profile, name: "Must roll back" },
            caseStudies: [{ ...baseline.caseStudies[0], outcome: "fixture rejects" }],
          },
          true,
        ),
      );
      assert.equal((await site.getHomepage()).profile.name, baseline.profile.name);

      const project = baseline.projects[0];

      await seed.run(
        {
          ...baseline,
          projects: [{ ...project, serviceKeys: ["product-development", "automation-ai"] }],
        },
        true,
      );
      await seed.run(
        {
          ...baseline,
          projects: [{ ...project, serviceKeys: ["automation-ai", "product-development"] }],
        },
        true,
      );
      assert.deepEqual(
        (await site.findProject(project.slug))?.services.map(({ key }) => key),
        ["automation-ai", "product-development"],
      );
      await assert.rejects(
        seed.run({ ...baseline, projects: [{ ...project, serviceKeys: ["unknown"] }] }, false),
        /unknown service/,
      );

      for (const table of [
        "portfolio_profiles",
        "portfolio_projects",
        "portfolio_project_case_studies",
        "portfolio_experiences",
        "portfolio_services",
        "portfolio_project_services",
      ]) {
        for (const role of ["anon", "authenticated", "service_role"]) {
          const { rows } = await sql.query(
            "SELECT has_table_privilege($1, $2, 'SELECT') AS exposed",
            [role, table],
          );

          assert.equal(rows[0].exposed, false, `${role} can read ${table}`);
        }
      }
    });
  },
);

test(
  "retirement removes assistant storage and published content while preserving Contact and other data",
  { timeout: 120_000 },
  async () => {
    await withDatabase(async (sql, prisma) => {
      for (const migration of (await migrationsInOrder()).filter((name) => name < retirement)) {
        await applyPrismaMigration(sql, migration);
      }

      await sql.query(`
      INSERT INTO workflow_instances (id, workflow_id, workflow_version, state, origin_channel)
      VALUES ('a0000000-0000-4000-8000-000000000027', 'contact', 1, '{}', 'web'),
             ('b0000000-0000-4000-8000-000000000027', 'meeting-booking', 1, '{}', 'web');
      INSERT INTO contact_requests (workflow_instance_id, name, email, message)
      VALUES ('a0000000-0000-4000-8000-000000000027', 'Visitor', 'visitor@example.test', 'Keep this message');
      INSERT INTO meetings (google_event_id, name, email, timezone, reason, starts_at, ends_at, status, raw_provider_payload)
      VALUES ('retired-event', 'Visitor', 'visitor@example.test', 'UTC', 'Retired booking', NOW(), NOW(), 'confirmed', '{}');
      INSERT INTO rate_limits (scope, key_hash, rule_id, count, reset_at)
      VALUES ('chat', 'removed', 'fixture', 1, NOW()), ('contact', 'retained', 'fixture', 1, NOW());
      INSERT INTO portfolio_profiles (name, headline, intro, philosophy) VALUES ('Owner edit', 'Engineer', 'Intro', 'Philosophy');
      INSERT INTO portfolio_experiences (key, name, period, role, label, details, display_order)
      VALUES ('custom-experience', 'Example studio', '2025', 'Engineer', 'Experience', ARRAY['Keep'], 1);
      INSERT INTO portfolio_projects (slug, title, summary, kind, category, cover, links, featured, questions, display_order)
      VALUES ('portfolio-assistant', 'Portfolio Assistant', 'Retired', 'real-project', 'AI', '{}', '[]', NULL, ARRAY['Old prompt'], 4),
             ('custom-project', 'Custom project', 'Keep owner content', 'real-project', 'Web',
              '{"source":"/images/fixture.png","altText":"Example","provenance":"Fixture","reference":"https://example.test/"}',
              '[]', '{"problem":"Keep","outcome":"Keep","questions":["Old prompt"]}', ARRAY['Old prompt'], 99);
      INSERT INTO portfolio_services (key, title, description, request_draft, examples, questions, display_order)
      VALUES ('custom-service', 'Custom service', 'Keep', 'Old draft', ARRAY['Keep'], ARRAY['Old prompt'], 99);
      INSERT INTO portfolio_project_services (project_slug, service_key, position)
      VALUES ('portfolio-assistant', 'custom-service', 1), ('custom-project', 'custom-service', 1);
      INSERT INTO portfolio_project_case_studies (project_slug, role, problem, contribution, outcome, capabilities, technology_keys)
      VALUES ('portfolio-assistant', 'Role', 'Problem', 'Contribution', 'Outcome', '{}', '{}');
      INSERT INTO portfolio_search_documents (key, source_kind, source_key, title, excerpt, embedding)
      VALUES ('retired', 'project', 'portfolio-assistant', 'Retired', 'Retired', array_fill(0::real, ARRAY[1536])::vector);
    `);
      const contactBefore = (await sql.query("SELECT * FROM contact_requests")).rows;

      const site = new PublicPortfolioService(new PrismaPublicPortfolioRepository(prisma));

      const project = await site.findProject("custom-project");

      assert.deepEqual(project?.featured, { problem: "Keep", outcome: "Keep" });
      assert.deepEqual(
        (await site.listProjects()).map(({ slug }) => slug),
        ["custom-project"],
      );
      assert.deepEqual(
        (await site.getHomepage()).featured.map(({ slug }) => slug),
        ["custom-project"],
      );
      assert.equal(await site.findProject("portfolio-assistant"), null);

      await applyPrismaMigration(sql, retirement);
      assert.deepEqual((await sql.query("SELECT * FROM contact_requests")).rows, contactBefore);
      assert.equal(
        (await sql.query("SELECT name FROM portfolio_profiles")).rows[0].name,
        "Owner edit",
      );
      assert.deepEqual((await sql.query("SELECT slug, featured FROM portfolio_projects")).rows, [
        { slug: "custom-project", featured: { problem: "Keep", outcome: "Keep" } },
      ]);
      assert.deepEqual(
        (await sql.query("SELECT project_slug FROM portfolio_project_services")).rows,
        [{ project_slug: "custom-project" }],
      );
      assert.equal(await prisma.projectCaseStudy.count(), 0);
      assert.deepEqual((await sql.query("SELECT scope FROM rate_limits")).rows, [
        { scope: "contact" },
      ]);
      for (const table of [
        "meetings",
        "workflow_instances",
        "workflow_reviews",
        "workflow_runs",
        "workflow_steps",
        "portfolio_search_documents",
      ]) {
        const { rows } = await sql.query("SELECT to_regclass($1) AS name", [`public.${table}`]);

        assert.equal(rows[0].name, null, table);
      }

      const columns = await sql.query(
        "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ANY($1) AND column_name = ANY($2)",
        [
          ["portfolio_projects", "portfolio_experiences", "portfolio_services"],
          ["questions", "request_draft"],
        ],
      );

      assert.equal(columns.rows.length, 0);
      await prisma.contactRequest.create({
        data: {
          workflowInstanceId: randomUUID(),
          name: "New visitor",
          email: "new@example.test",
          message: "Independent contact",
        },
      });
      assert.equal(await prisma.contactRequest.count(), 2);
      const seed = new PortfolioSeedService(new PrismaPortfolioSeedRepository(prisma));

      await seed.run(baseline, true);
      assert.equal(await prisma.project.count(), 9);
      assert.equal(
        await prisma.project.findUnique({ where: { slug: "portfolio-assistant" } }),
        null,
      );
      assert.equal(await prisma.project.count({ where: { slug: "custom-project" } }), 1);
    });
  },
);
