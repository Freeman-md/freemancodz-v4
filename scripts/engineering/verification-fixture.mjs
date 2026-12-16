export async function runVerificationFixture({ stage, kind, report, helpers, browser }) {
  let entered = false;

  try {
    await helpers.withDisposablePostgres(async (fixture) => {
      entered = true;
      report.fixture = {
        id: fixture.environment.FREEMANCODZ_FIXTURE_ID,
        image: helpers.POSTGRES_IMAGE,
        major: 15,
        migrations: 0,
        cleanup: "NOT RUN",
      };
      await stage("database-fixture", async () => ({ code: 0 }));
      const prepared = await stage("migrations", async () => {
        try {
          report.fixture.migrations = await fixture.prepare();
        } catch (error) {
          throw new Error(fixture.redact(error.message));
        }

        console.log(`Applied ${report.fixture.migrations} committed migrations and fixture seed.`);

        return { code: 0 };
      });

      if (prepared && kind === "quality") {
        const { runDatabaseSuite } = await import("../../tests/integration/run-database.mjs");

        await stage("database", () => runDatabaseSuite(fixture));
        await stage("production-build", () => browser.runStagedPortfolio(fixture, "build-only"));
      } else if (prepared) {
        await stage("browser", () => browser.runStagedPortfolio(fixture, "browser-only"));
      }
    });
    report.fixture.cleanup = "PASS";
    await stage("fixture-cleanup", async () => ({ code: 0 }));
  } catch (error) {
    await stage(
      entered ? "fixture-cleanup" : "database-fixture",
      async () => {
        throw error;
      },
      { blocked: !entered },
    );
  }
}
