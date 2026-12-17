import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPublicPortfolioRepository } from "@/modules/portfolio/repositories/public-portfolio.repository";
import { PublicPortfolioService } from "@/modules/portfolio/services/public-portfolio.service";
import { PrismaPortfolioSeedRepository } from "@/modules/portfolio/repositories/portfolio-seed.repository";
import { PortfolioSeedService } from "@/modules/portfolio/seed.service";
import { applyPrismaMigration, portfolioSeedFixture } from "../apply-prisma-migration";
import {
  baseline,
  migrationsInOrder,
  retirement,
  withDatabase,
} from "./portfolio-database-fixture";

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
      assert.equal(await prisma.project.count(), 9);
      assert.equal(await site.findProject("portfolio-assistant"), null);
      assert.equal(await site.findProject("missing"), null);
      const home = await site.getHomepage();

      assert.equal(home.profile.name, "Freeman Madudili");
      assert.deepEqual(
        home.featured.map(({ slug }) => slug),
        ["jpscents", "pay4me-withradius", "study-abroad-workflow"],
      );
      assert.equal((await site.findProject("study-abroad-workflow"))?.study?.beforeUrl, null);
      assert.ok(await site.findProject("across-the-horizon"));
      assert.equal(home.experience.length, 4);
      assert.equal(home.services.length, 2);

      // Missing seed entries remain published. Retirement must therefore use a migration.
      await seed.run(
        { ...baseline, projects: [], caseStudies: [], experience: [], services: [] },
        true,
      );
      assert.equal(await prisma.project.count(), 9);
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
